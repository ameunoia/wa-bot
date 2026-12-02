import type { Context } from 'hono';
import QRCode from 'qrcode';
import { logger } from '../../config/logger.js';
import { whatsapp } from '../../whatsapp/connection.js';
import { listGroups } from '../../whatsapp/groups.js';
import { sendMessageSchema } from './messaging.schema.js';
import { sendGroupMessage } from './messaging.service.js';

export function getWhatsAppStatus(c: Context) {
  const snapshot = whatsapp.snapshot();

  return c.json({
    success: true,
    data: {
      status: snapshot.status,
      connected: whatsapp.isConnected(),
      jid: snapshot.jid,
      reconnectAttempts: snapshot.attempts,
    },
  });
}

export async function getWhatsAppQr(c: Context) {
  const snapshot = whatsapp.snapshot();

  if (snapshot.status !== 'qr' || !snapshot.qr) {
    return c.json(
      {
        success: false,
        error: 'QR tidak tersedia: WhatsApp sudah terautentikasi atau belum meminta autentikasi',
      },
      409,
    );
  }

  const dataUrl = await QRCode.toDataURL(snapshot.qr, { margin: 1, width: 320 });

  return c.json({ success: true, data: { qr: snapshot.qr, dataUrl } });
}

export async function getGroups(c: Context) {
  const socket = whatsapp.isConnected() ? whatsapp.getSocket() : null;

  if (!socket) {
    return c.json({ success: false, error: 'WhatsApp belum terhubung' }, 503);
  }

  try {
    const groups = await listGroups(socket);
    return c.json({ success: true, data: groups });
  } catch (error) {
    logger.error({ err: error }, 'Gagal mengambil daftar grup');
    return c.json({ success: false, error: 'Gagal mengambil daftar grup dari WhatsApp' }, 502);
  }
}

export async function postSendMessage(c: Context) {
  const body: unknown = await c.req.json().catch(() => null);
  const parsed = sendMessageSchema.safeParse(body);

  if (!parsed.success) {
    return c.json(
      {
        success: false,
        error: 'Request tidak valid',
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
      400,
    );
  }

  const result = await sendGroupMessage(parsed.data);

  if (!result.ok) {
    return c.json({ success: false, error: result.error }, result.status);
  }

  return c.json(
    { success: true, message: 'Message sent successfully.', data: { messageId: result.messageId } },
    200,
  );
}
