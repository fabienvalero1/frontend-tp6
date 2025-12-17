export type EntityType = 'container' | 'process';

export interface MetricPoint {
  timestamp: string; // ISO string
  cpuPercent: number;
  memoryPercent: number;
}

export interface MonitoredEntity {
  id: string;
  name: string;
  type: EntityType;
}

export interface Thresholds {
  cpuWarning: number;
  cpuCritical: number;
  memoryWarning: number;
  memoryCritical: number;
}

export interface User {
  username: string;
  token: string;
}


