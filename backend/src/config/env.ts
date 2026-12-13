import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

/**
 * Centralized application configuration loaded from environment variables.
 */
export interface AppConfig {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  dbPath: string;
  corsOrigin: string;
  adminEmail: string;
  adminPassword: string;
  adminName: string;
}

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 4000),
    jwtSecret: process.env.JWT_SECRET ?? 'event-horizon-dev-secret-key-2026',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
    dbPath: process.env.DB_PATH ?? path.resolve(process.cwd(), 'data', 'events.db'),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    adminEmail: process.env.ADMIN_EMAIL ?? 'admin@eventhorizon.dev',
    adminPassword: process.env.ADMIN_PASSWORD ?? 'Admin@123',
    adminName: process.env.ADMIN_NAME ?? 'EventHorizon Admin',
  };
}
