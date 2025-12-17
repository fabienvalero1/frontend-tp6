import type { EntityType, MetricPoint, MonitoredEntity, User } from './types';

// Change this URL to match your Go backend base URL.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function login(username: string, password: string): Promise<User> {
  // Expected backend endpoint: POST /api/login { username, password } -> { token }
  const res = await fetch(`${BASE_URL}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  const data = await handleResponse<{ token: string }>(res);
  return { username, token: data.token };
}

export async function fetchEntities(
  token: string,
): Promise<MonitoredEntity[]> {
  // Expected backend endpoint: GET /api/entities -> [{ id, name, type }]
  const res = await fetch(`${BASE_URL}/api/entities`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return handleResponse<MonitoredEntity[]>(res);
}

export async function fetchMetrics(
  token: string,
  entityId: string,
  entityType: EntityType,
): Promise<MetricPoint[]> {
  // Expected backend endpoint:
  // GET /api/metrics?entityId=...&entityType=container|process
  const url = new URL(`${BASE_URL}/api/metrics`);
  url.searchParams.set('entityId', entityId);
  url.searchParams.set('entityType', entityType);

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return handleResponse<MetricPoint[]>(res);
}


