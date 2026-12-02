import { serve } from '@hono/node-server';
import { app } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { whatsapp } from './whatsapp/connection.js';

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  logger.info({ port: info.port, env: env.NODE_ENV }, 'HTTP server berjalan');
});

let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Shutdown dimulai');

  const forceExit = setTimeout(() => {
    logger.error('Shutdown melebihi 10 detik, keluar paksa');
    process.exit(1);
  }, 10_000);
  forceExit.unref();

  await new Promise<void>((resolve) => server.close(() => resolve()));

  try {
    await whatsapp.stop();
  } catch (error) {
    logger.error({ err: error }, 'Gagal menutup koneksi WhatsApp');
  }

  logger.info('Shutdown selesai');
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled promise rejection');
});

logger.info('Memulai koneksi WhatsApp...');
await whatsapp.start();
