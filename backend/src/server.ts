import { createApp } from './app.js';
import { seedDatabase } from './db/seed.js';

async function bootstrap(): Promise<void> {
  const { app, db, config, close } = createApp();
  await seedDatabase(db, config);

  const server = app.listen(config.port, () => {
    console.log(`EventHorizon API running on http://localhost:${config.port}`);
    console.log(`SQLite database: ${config.dbPath}`);
  });

  const shutdown = () => {
    server.close(() => {
      close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
