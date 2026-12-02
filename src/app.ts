import { Hono } from 'hono';
import { logger } from './config/logger.js';
import { apiKeyAuth } from './middleware/auth.middleware.js';
import { rateLimit } from './middleware/rate-limit.middleware.js';
import {
  getGroups,
  getWhatsAppQr,
  getWhatsAppStatus,
  postSendMessage,
} from './modules/messaging/messaging.controller.js';
import { whatsapp } from './whatsapp/connection.js';

export const app = new Hono();

app.get('/health', (c) =>
  c.json({
    success: true,
    data: {
      service: 'running',
      whatsapp: whatsapp.isConnected() ? 'connected' : 'disconnected',
    },
  }),
);

const api = new Hono();

api.use('*', rateLimit({ limit: 60, windowMs: 60_000 }));
api.use('*', apiKeyAuth);

api.get('/whatsapp/status', getWhatsAppStatus);
api.get('/whatsapp/qr', getWhatsAppQr);
api.get('/whatsapp/groups', getGroups);
api.post('/whatsapp/send-message', postSendMessage);

app.route('/api', api);

app.notFound((c) => c.json({ success: false, error: 'Endpoint tidak ditemukan' }, 404));

app.onError((error, c) => {
  logger.error({ err: error, path: c.req.path }, 'Error tidak tertangani');
  return c.json({ success: false, error: 'Internal server error' }, 500);
});
