import { logger } from '../../config/logger.js';
import { whatsapp } from '../../whatsapp/connection.js';
import { isGroupJid } from '../../whatsapp/groups.js';
import type { SendMessageInput } from './messaging.schema.js';

export type SendResult =
  | { ok: true; messageId: string | null }
  | { ok: false; status: 400 | 404 | 502 | 503; error: string };

export async function sendGroupMessage(input: SendMessageInput): Promise<SendResult> {
  if (!isGroupJid(input.groupId)) {
    return { ok: false, status: 400, error: 'groupId bukan JID grup yang valid' };
  }

  if (!whatsapp.isConnected()) {
    return { ok: false, status: 503, error: 'WhatsApp belum terhubung' };
  }

  const socket = whatsapp.getSocket();
  if (!socket) {
    return { ok: false, status: 503, error: 'WhatsApp belum terhubung' };
  }

  // Bot harus benar-benar anggota grup sebelum kirim.
  try {
    await socket.groupMetadata(input.groupId);
  } catch (error) {
    logger.warn(
      { groupId: input.groupId, reason: error instanceof Error ? error.message : String(error) },
      'Grup tidak dapat diakses',
    );
    return { ok: false, status: 404, error: 'Grup tidak ditemukan atau bot bukan anggotanya' };
  }

  try {
    const sent = await socket.sendMessage(input.groupId, { text: input.message });
    const messageId = sent?.key.id ?? null;

    logger.info(
      { groupId: input.groupId, messageId, length: input.message.length },
      'Pesan grup terkirim',
    );

    return { ok: true, messageId };
  } catch (error) {
    logger.error({ err: error, groupId: input.groupId }, 'Gagal mengirim pesan grup');
    return { ok: false, status: 502, error: 'Gagal mengirim pesan ke WhatsApp' };
  }
}
