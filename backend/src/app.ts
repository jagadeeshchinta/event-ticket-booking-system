import express, { type Express } from 'express';
import cors from 'cors';
import type { DatabaseSync } from 'node:sqlite';
import { loadConfig, type AppConfig } from './config/env.js';
import { createDatabase } from './db/database.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authenticate } from './middleware/authMiddleware.js';
import { SqliteUserRepository } from './repositories/UserRepository.js';
import { SqliteEventRepository } from './repositories/EventRepository.js';
import { SqliteBookingRepository } from './repositories/BookingRepository.js';
import { AuthService } from './services/AuthService.js';
import { EventService } from './services/EventService.js';
import { BookingService } from './services/BookingService.js';
import { AuthController } from './controllers/AuthController.js';
import { EventController } from './controllers/EventController.js';
import { BookingController } from './controllers/BookingController.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { createBookingRouter } from './routes/bookingRoutes.js';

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

  const authMiddleware = authenticate(config.jwtSecret);

  const userRepo = new SqliteUserRepository(db);
  const eventRepo = new SqliteEventRepository(db);
  const bookingRepo = new SqliteBookingRepository(db);

  const authService = new AuthService(userRepo, config.jwtSecret, config.jwtExpiresIn);
  const eventService = new EventService(eventRepo);
  const bookingService = new BookingService(db, eventRepo, bookingRepo);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  const app = express();
  app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', createAuthRouter(authController, authMiddleware));
  app.use('/api/events', createEventRouter(eventController, bookingController, authMiddleware));
  app.use('/api/bookings', createBookingRouter(bookingController, authMiddleware));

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
