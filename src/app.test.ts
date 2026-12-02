process.env.BOT_API_KEY = 'test-key-1234567890';
process.env.WHATSAPP_SESSION_PATH = process.env.WHATSAPP_SESSION_PATH ?? './auth';
process.env.LOG_LEVEL = 'silent';

const { app } = await import('./app.js');

const KEY = 'test-key-1234567890';

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`FAIL: ${msg}`);
}

const health = await app.request('/health');
const healthBody = (await health.json()) as { success: boolean; data: { whatsapp: string } };
assert(health.status === 200, 'GET /health 200');
assert(healthBody.data.whatsapp === 'disconnected', 'health: whatsapp disconnected tanpa koneksi');

const noKey = await app.request('/api/whatsapp/status');
assert(noKey.status === 401, 'tanpa API key -> 401');

const wrongKey = await app.request('/api/whatsapp/status', { headers: { 'x-api-key': 'salah' } });
assert(wrongKey.status === 401, 'API key salah -> 401');

const status = await app.request('/api/whatsapp/status', { headers: { 'x-api-key': KEY } });
const statusBody = (await status.json()) as { success: boolean; data: { status: string } };
assert(status.status === 200, 'API key benar -> 200');
assert(statusBody.data.status === 'idle', 'status awal idle');

const bearer = await app.request('/api/whatsapp/status', {
  headers: { authorization: `Bearer ${KEY}` },
});
assert(bearer.status === 200, 'Authorization: Bearer diterima');

const qr = await app.request('/api/whatsapp/qr', { headers: { 'x-api-key': KEY } });
assert(qr.status === 409, 'QR belum tersedia -> 409');

const badJid = await app.request('/api/whatsapp/send-message', {
  method: 'POST',
  headers: { 'x-api-key': KEY, 'content-type': 'application/json' },
  body: JSON.stringify({ groupId: '628123456789@s.whatsapp.net', message: 'hai' }),
});
assert(badJid.status === 400, 'JID personal -> 400');

const emptyMessage = await app.request('/api/whatsapp/send-message', {
  method: 'POST',
  headers: { 'x-api-key': KEY, 'content-type': 'application/json' },
  body: JSON.stringify({ groupId: '6287811008278-1615199538@g.us', message: '   ' }),
});
assert(emptyMessage.status === 400, 'message kosong -> 400');

const notConnected = await app.request('/api/whatsapp/send-message', {
  method: 'POST',
  headers: { 'x-api-key': KEY, 'content-type': 'application/json' },
  body: JSON.stringify({ groupId: '6287811008278-1615199538@g.us', message: 'hai' }),
});
assert(notConnected.status === 503, 'WhatsApp belum terhubung -> 503');

const groups = await app.request('/api/whatsapp/groups', { headers: { 'x-api-key': KEY } });
assert(groups.status === 503, 'groups tanpa koneksi -> 503');

const notFound = await app.request('/api/tidak-ada', { headers: { 'x-api-key': KEY } });
assert(notFound.status === 404, 'route tidak dikenal -> 404 JSON');

console.log('http api OK');
