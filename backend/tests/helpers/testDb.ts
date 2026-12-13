import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createApp, type AppInstance } from '../../src/app.js';
import type { AppConfig } from '../../src/config/env.js';

export interface TestContext extends AppInstance {
  dbFile: string;
  cleanup: () => void;
}

/**
 * Creates a fresh app instance backed by a real temporary SQLite file on disk.
 */
export function createTestContext(overrides: Partial<AppConfig> = {}): TestContext {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-kata-test-'));
  const dbFile = path.join(tempDir, `test-${crypto.randomUUID()}.db`);

  const instance = createApp({
    dbPath: dbFile,
    jwtSecret: 'test-jwt-secret-key',
    jwtExpiresIn: '1h',
    ...overrides,
  });

  return {
    ...instance,
    dbFile,
    cleanup: () => {
      instance.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    },
  };
}
