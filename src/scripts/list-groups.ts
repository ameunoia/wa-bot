import { logger } from '../config/logger.js';
import { whatsapp } from '../whatsapp/connection.js';
import { listGroups } from '../whatsapp/groups.js';

// Dipakai untuk verifikasi Phase 3: `npm run groups`.
try {
  await whatsapp.start();
  const socket = await whatsapp.waitForConnected();
  const groups = await listGroups(socket);

  logger.info({ total: groups.length }, 'Daftar grup WhatsApp');
  console.table(groups);
} catch (error) {
  logger.error({ err: error }, 'Gagal membaca daftar grup');
  process.exitCode = 1;
} finally {
  await whatsapp.stop();
}
