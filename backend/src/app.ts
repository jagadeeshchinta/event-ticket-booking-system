import express, { type Express } from 'express';
import cors from 'cors';
import type { DatabaseSync } from 'node:sqlite';
import { loadConfig, type AppConfig } from './config/env.js';
import { createDatabase } from './db/database.js';
import { errorHandler } from './middleware/errorHandler.js';

export interface AppInstance {
  app: Express;
  db: DatabaseSync;
  config: AppConfig;
  close: () => void;
}

/**
 * Builds and configures the Express application with an isolated persistent SQLite database.
 */
export function createApp(overrides: Partial<AppConfig> = {}): AppInstance {
  const config: AppConfig = { ...loadConfig(), ...overrides };
  const db = createDatabase(config.dbPath);

  const app = express();
  app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use(errorHandler);

  return {
    app,
    db,
    config,
    close: () => {
      db.close();
    },
  };
}
