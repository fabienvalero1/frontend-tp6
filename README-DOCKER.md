# Guide Docker - Dashboard de Monitoring

## Prérequis

- Docker installé sur votre machine
- Docker Compose installé (généralement inclus avec Docker Desktop)
- Port 3000 et 8080 disponibles

## Démarrage rapide

### Lancer toute l'application

```bash
docker-compose up -d
```

Cette commande va :
1. Construire les images Docker pour le backend et le frontend
2. Démarrer les deux services
3. Le frontend sera accessible sur `http://localhost:3000`
4. Le backend sera accessible sur `http://localhost:8080`

### Voir les logs

```bash
# Tous les services
docker-compose logs -f

# Backend uniquement
docker-compose logs -f backend

# Frontend uniquement
docker-compose logs -f frontend
```

### Arrêter l'application

```bash
docker-compose down
```

### Reconstruire les images

Si vous avez modifié le code source :

```bash
docker-compose up -d --build
```

## Accès à l'application

1. Ouvrez votre navigateur sur `http://localhost:3000`
2. Connectez-vous avec :
   - **Utilisateur** : `admin`
   - **Mot de passe** : `admin`

## Architecture Docker

### Backend (Go)
- **Image** : Multi-stage build avec `golang:1.24-alpine` et `alpine:latest`
- **Port** : 8080
- **Volume** : Accès au socket Docker (`/var/run/docker.sock`) pour monitorer les conteneurs
- **Healthcheck** : Vérifie `/api/health` toutes les 30 secondes

### Frontend (React + Vite)
- **Image** : Multi-stage build avec `node:20-alpine` et `nginx:alpine`
- **Port** : 3000 (mappé vers 80 dans le conteneur)
- **Serveur** : Nginx pour servir les fichiers statiques
- **Healthcheck** : Vérifie `/health` toutes les 30 secondes

### Network
Les deux services communiquent via un réseau bridge nommé `tp6-network`.

## Variables d'environnement

### Backend
- `PORT` : Port d'écoute (défaut: 8080)
- `TP6_USER` : Nom d'utilisateur pour l'authentification (défaut: admin)
- `TP6_PASS` : Mot de passe pour l'authentification (défaut: admin)

### Frontend
- `VITE_API_URL` : URL de l'API backend (défaut: http://localhost:8080)

Pour modifier ces variables, éditez le fichier `docker-compose.yml`.

## Dépannage

### Le backend ne peut pas accéder au socket Docker

Sur Linux, assurez-vous que le socket Docker est accessible :
```bash
sudo chmod 666 /var/run/docker.sock
```

Sur Windows/Mac avec Docker Desktop, cela devrait fonctionner automatiquement.

### Les ports sont déjà utilisés

Si les ports 3000 ou 8080 sont déjà utilisés, modifiez le fichier `docker-compose.yml` :

```yaml
ports:
  - "VOTRE_PORT:80"  # Pour le frontend
  - "VOTRE_PORT:8080"  # Pour le backend
```

### Reconstruire complètement

Pour supprimer tous les conteneurs, volumes et images :

```bash
docker-compose down -v --rmi all
docker-compose up -d --build
```

## Développement

Pour le développement, il est recommandé d'utiliser les serveurs de développement locaux :

```bash
# Backend
cd backend
go run main.go

# Frontend (dans un autre terminal)
cd frontend
npm install
npm run dev
```

Docker est principalement utilisé pour la production ou les tests d'intégration.
