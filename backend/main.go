package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/docker/docker/api/types"
	"github.com/docker/docker/api/types/container"
	"github.com/docker/docker/client"
	"github.com/shirou/gopsutil/v3/cpu"
	"github.com/shirou/gopsutil/v3/mem"
	"github.com/shirou/gopsutil/v3/process"
)

// --- Domain types exposed to the frontend ---

type EntityType string

const (
	EntityTypeContainer EntityType = "container"
	EntityTypeProcess   EntityType = "process"
)

type Entity struct {
	ID   string     `json:"id"`
	Name string     `json:"name"`
	Type EntityType `json:"type"`
}

type MetricPoint struct {
	Timestamp     time.Time `json:"timestamp"`
	CPUPercent    float64   `json:"cpuPercent"`
	MemoryPercent float64   `json:"memoryPercent"`
}

// --- Auth model (simple in-memory token) ---

const staticToken = "demo-token"

type LoginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type LoginResponse struct {
	Token string `json:"token"`
}

// validateCredentials is intentionally simple for the TP.
func validateCredentials(username, password string) bool {
	envUser := os.Getenv("TP6_USER")
	envPass := os.Getenv("TP6_PASS")
	if envUser != "" && envPass != "" {
		return username == envUser && password == envPass
	}
	// Valeurs par défaut pour le TP
	return username == "admin" && password == "admin"
}

// --- Docker client helpers ---

func newDockerClient(ctx context.Context) (*client.Client, error) {
	return client.NewClientWithOpts(
		client.FromEnv,
		client.WithAPIVersionNegotiation(),
	)
}

// computeContainerCPUPercent reproduces la formule officielle Docker.
func computeContainerCPUPercent(previousCPU, previousSystem uint64, stats *types.StatsJSON) float64 {
	cpuDelta := float64(stats.CPUStats.CPUUsage.TotalUsage - previousCPU)
	systemDelta := float64(stats.CPUStats.SystemUsage - previousSystem)
	if systemDelta <= 0.0 || cpuDelta <= 0.0 {
		return 0
	}

	onlineCPUs := float64(stats.CPUStats.OnlineCPUs)
	if onlineCPUs == 0 {
		onlineCPUs = float64(len(stats.CPUStats.CPUUsage.PercpuUsage))
	}

	return (cpuDelta / systemDelta) * onlineCPUs * 100.0
}

func getContainerMetrics(ctx context.Context, cli *client.Client, id string) (*MetricPoint, error) {
	stats, err := cli.ContainerStatsOneShot(ctx, id)
	if err != nil {
		return nil, err
	}
	defer stats.Body.Close()

	var s types.StatsJSON
	if err := json.NewDecoder(stats.Body).Decode(&s); err != nil {
		return nil, err
	}

	cpuPercent := computeContainerCPUPercent(
		s.PreCPUStats.CPUUsage.TotalUsage,
		s.PreCPUStats.SystemUsage,
		&s,
	)

	var memPercent float64
	if limit := float64(s.MemoryStats.Limit); limit > 0 {
		memPercent = float64(s.MemoryStats.Usage) / limit * 100.0
	}

	return &MetricPoint{
		Timestamp:     time.Now().UTC(),
		CPUPercent:    cpuPercent,
		MemoryPercent: memPercent,
	}, nil
}

func listContainerEntities(ctx context.Context, cli *client.Client) ([]Entity, error) {
	containers, err := cli.ContainerList(ctx, container.ListOptions{All: true})
	if err != nil {
		return nil, err
	}

	entities := make([]Entity, 0, len(containers))
	for _, c := range containers {
		name := strings.Join(c.Names, ",")
		if name == "" {
			name = c.ID[:12]
		} else {
			// Les noms Docker commencent souvent par "/"
			name = strings.TrimPrefix(strings.Split(name, ",")[0], "/")
		}
		entities = append(entities, Entity{
			ID:   c.ID,
			Name: name,
			Type: EntityTypeContainer,
		})
	}
	return entities, nil
}

// --- Host process metrics with gopsutil ---

func listProcessEntities() ([]Entity, error) {
	procs, err := process.Processes()
	if err != nil {
		return nil, err
	}

	entities := make([]Entity, 0, len(procs))
	for _, p := range procs {
		pid := p.Pid
		name, _ := p.Name()
		if name == "" {
			continue
		}
		entities = append(entities, Entity{
			ID:   strconv.Itoa(int(pid)),
			Name: name,
			Type: EntityTypeProcess,
		})
	}
	return entities, nil
}

func getProcessMetrics(ctx context.Context, pid int32) (*MetricPoint, error) {
	p, err := process.NewProcess(pid)
	if err != nil {
		return nil, err
	}

	cpuPercent, err := p.CPUPercentWithContext(ctx)
	if err != nil {
		return nil, err
	}

	memPercent, err := p.MemoryPercentWithContext(ctx)
	if err != nil {
		return nil, err
	}

	return &MetricPoint{
		Timestamp:     time.Now().UTC(),
		CPUPercent:    cpuPercent,
		MemoryPercent: float64(memPercent),
	}, nil
}

// --- HTTP handlers ---

func writeJSON(w http.ResponseWriter, status int, payload interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if payload != nil {
		if err := json.NewEncoder(w).Encode(payload); err != nil {
			log.Printf("error writing json response: %v", err)
		}
	}
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func loginHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	var req LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid json body")
		return
	}

	if !validateCredentials(req.Username, req.Password) {
		writeError(w, http.StatusUnauthorized, "invalid credentials")
		return
	}

	writeJSON(w, http.StatusOK, LoginResponse{Token: staticToken})
}

func authMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		authHeader := r.Header.Get("Authorization")
		if !strings.HasPrefix(authHeader, "Bearer ") {
			writeError(w, http.StatusUnauthorized, "missing bearer token")
			return
		}
		token := strings.TrimPrefix(authHeader, "Bearer ")
		if token != staticToken {
			writeError(w, http.StatusUnauthorized, "invalid token")
			return
		}
		next.ServeHTTP(w, r)
	})
}

func entitiesHandler(dockerCli *client.Client) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
		defer cancel()

		containers, err := listContainerEntities(ctx, dockerCli)
		if err != nil {
			log.Printf("error listing containers: %v", err)
		}

		processes, err := listProcessEntities()
		if err != nil {
			log.Printf("error listing processes: %v", err)
		}

		all := append(containers, processes...)
		writeJSON(w, http.StatusOK, all)
	}
}

func parseEntityType(v string) (EntityType, error) {
	switch EntityType(v) {
	case EntityTypeContainer:
		return EntityTypeContainer, nil
	case EntityTypeProcess:
		return EntityTypeProcess, nil
	default:
		return "", errors.New("unknown entityType")
	}
}

func metricsHandler(dockerCli *client.Client) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 8*time.Second)
		defer cancel()

		entityID := r.URL.Query().Get("entityId")
		entityTypeStr := r.URL.Query().Get("entityType")
		if entityID == "" || entityTypeStr == "" {
			writeError(w, http.StatusBadRequest, "entityId and entityType are required")
			return
		}

		entityType, err := parseEntityType(entityTypeStr)
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}

		var point *MetricPoint

		switch entityType {
		case EntityTypeContainer:
			point, err = getContainerMetrics(ctx, dockerCli, entityID)
		case EntityTypeProcess:
			pid64, errConv := strconv.ParseInt(entityID, 10, 32)
			if errConv != nil {
				writeError(w, http.StatusBadRequest, "invalid process id")
				return
			}
			point, err = getProcessMetrics(ctx, int32(pid64))
		}

		if err != nil {
			log.Printf("error fetching metrics for %s (%s): %v", entityID, entityType, err)
			writeError(w, http.StatusInternalServerError, "failed to collect metrics")
			return
		}

		// On renvoie un tableau pour coller au modèle série temporelle du frontend.
		writeJSON(w, http.StatusOK, []MetricPoint{*point})
	}
}

// optional: simple health endpoint
func healthHandler(w http.ResponseWriter, r *http.Request) {
	// Exemple: on peut retourner des infos CPU / RAM globales
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()

	cpuPercent, _ := cpu.PercentWithContext(ctx, time.Second, false)
	vm, _ := mem.VirtualMemoryWithContext(ctx)

	info := map[string]interface{}{
		"status": "ok",
		"time":   time.Now().UTC(),
	}
	if len(cpuPercent) > 0 {
		info["cpuPercent"] = cpuPercent[0]
	}
	if vm != nil {
		info["memoryPercent"] = vm.UsedPercent
	}
	writeJSON(w, http.StatusOK, info)
}

// --- CORS middleware ---

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin == "" {
			origin = "*"
		}

		w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Vary", "Origin")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type,Authorization")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func main() {
	ctx := context.Background()
	dockerCli, err := newDockerClient(ctx)
	if err != nil {
		log.Printf("warning: failed to connect to Docker daemon: %v", err)
		log.Println("Docker-related endpoints will likely fail until this is fixed.")
	}

	mux := http.NewServeMux()

	// Public
	mux.HandleFunc("/api/login", loginHandler)
	mux.HandleFunc("/api/health", healthHandler)

	// Protected
	protected := http.NewServeMux()
	if dockerCli != nil {
		protected.Handle("/api/entities", entitiesHandler(dockerCli))
		protected.Handle("/api/metrics", metricsHandler(dockerCli))
	} else {
		// Fallback handlers when Docker n'est pas disponible
		protected.HandleFunc("/api/entities", func(w http.ResponseWriter, r *http.Request) {
			writeError(w, http.StatusServiceUnavailable, "docker daemon not available")
		})
		protected.HandleFunc("/api/metrics", func(w http.ResponseWriter, r *http.Request) {
			writeError(w, http.StatusServiceUnavailable, "docker daemon not available")
		})
	}

	mux.Handle("/api/entities", authMiddleware(protected))
	mux.Handle("/api/metrics", authMiddleware(protected))

	handler := corsMiddleware(mux)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	addr := fmt.Sprintf(":%s", port)
	log.Printf("Backend listening on %s", addr)
	if err := http.ListenAndServe(addr, handler); err != nil {
		log.Fatalf("server error: %v", err)
	}
}



