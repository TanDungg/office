import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import type { GameRepository } from './repositories/GameRepository.js';
import { PrismaGameRepository } from './repositories/PrismaGameRepository.js';
import { SqliteGameRepository } from './repositories/SqliteGameRepository.js';
import { createLogger } from './utils/logger.js';

const config = loadConfig();
const logger = createLogger(config);

const repo: GameRepository =
  config.dbDriver === 'postgres'
    ? new PrismaGameRepository(config.databaseUrl || undefined)
    : new SqliteGameRepository(config.dbPath);

const app = createApp(repo, config);

const server = app.listen(config.port, () => {
  logger.info(
    {
      port: config.port,
      driver: repo.driverName,
      docs: `http://localhost:${config.port}/api/docs`,
    },
    'Office Survivor API server started'
  );
});

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Graceful shutdown initiated');

  const forceExit = setTimeout(() => {
    process.exit(0);
  }, 1500);
  forceExit.unref();

  server.close(async () => {
    clearTimeout(forceExit);
    try {
      await repo.close();
      logger.info('Database connection closed');
      process.exit(0);
    } catch (err) {
      logger.error({ err }, 'Error closing database connection');
      process.exit(1);
    }
  });

  server.closeAllConnections?.();
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
