import app from './app.js';
import { config } from './config.js';
import { runMigrations } from './db/migrate.js';
import { closePool } from './db/pool.js';

async function start() {
  await runMigrations();

  const server = app.listen(config.port, () => {
    console.log(`Sweety API running on http://localhost:${config.port}`);
  });

  const shutdown = async () => {
    console.log('Shutting down gracefully...');
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start Sweety API:', err);
  process.exit(1);
});
