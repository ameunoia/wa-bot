import { logger } from './config/logger.js';
import { whatsapp } from './whatsapp/connection.js';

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

const { status } = whatsapp.snapshot();
logger.info({ status }, 'Phase 2: connection manager aktif (HTTP API menyusul di Phase 4)');
