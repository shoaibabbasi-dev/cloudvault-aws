import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './db/prisma';
import { getStorageService } from './services/storage';
import { logger } from './utils/logger';

async function bootstrap() {
  const storage = getStorageService();
  await prisma.$connect();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`CloudVault API listening on http://localhost:${env.PORT}`, {
      environment: env.NODE_ENV,
      storageProvider: storage.provider,
      bucketLabel: storage.bucketLabel,
    });
  });

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error('Failed to start CloudVault backend', { err });
  process.exit(1);
});
