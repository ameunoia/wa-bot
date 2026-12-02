# wa-bot

WhatsApp bot: HTTP request → kirim teks ke grup internal. Lihat `SPEC.md`.

Stack: Node.js ≥22, TypeScript (ESM, strict), Hono, `@whiskeysockets/baileys`, Zod, Pino, qrcode.

## Setup

```bash
npm install
cp .env.example .env   # isi BOT_API_KEY minimal 16 karakter
npm run dev
```

## Scripts

| Script              | Isi                                          |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | `node --watch` + tsx, load `.env`            |
| `npm run build`     | `tsc` → `dist/`                              |
| `npm start`         | jalankan `dist/index.js`                     |
| `npm run typecheck` | `tsc --noEmit`                               |
| `npm run lint`      | alias `tsc --noEmit` (belum ada ESLint)      |
| `npm test`          | `node --test` untuk `src/**/*.test.ts`       |
| `npm run groups`    | konek sekali, cetak daftar grup, lalu keluar |

## API

Semua endpoint `/api/*` wajib header `x-api-key: <BOT_API_KEY>` (atau `Authorization: Bearer <key>`).
Rate limit 60 request/menit per IP. Endpoint QR tidak menerima key lewat query string (bocor di log/history).

| Method | Path                          | Sukses | Gagal                                             |
| ------ | ----------------------------- | ------ | ------------------------------------------------- |
| GET    | `/health`                     | 200    | —                                                 |
| GET    | `/api/whatsapp/status`        | 200    | 401                                               |
| GET    | `/api/whatsapp/qr`            | 200    | 401, 409 (QR tidak sedang diminta)                |
| GET    | `/api/whatsapp/groups`        | 200    | 401, 502, 503 (belum terhubung)                   |
| POST   | `/api/whatsapp/send-message`  | 200    | 400 (validasi), 401, 404 (grup), 502, 503         |

```bash
KEY=$(grep '^BOT_API_KEY=' .env | cut -d= -f2-)

curl localhost:3001/health
curl -H "x-api-key: $KEY" localhost:3001/api/whatsapp/status
curl -H "x-api-key: $KEY" localhost:3001/api/whatsapp/groups
curl -X POST localhost:3001/api/whatsapp/send-message \
  -H "x-api-key: $KEY" -H 'content-type: application/json' \
  -d '{"groupId":"628xxxx-1600000000@g.us","message":"Halo dari bot"}'
```

Bentuk response: sukses `{ "success": true, "data": ... }` (send-message menambah `message`), gagal `{ "success": false, "error": "..." }`.

## Status

- Phase 1 (setup, env, logger) — selesai.
- Phase 2 (koneksi Baileys: QR, session `auth/`, status, reconnect, shutdown) — selesai.
- Phase 3 (daftar grup + nama grup) — selesai.
- Phase 4 (HTTP API, API key, rate limit, send message) — selesai.

## WhatsApp session

- Scan QR di terminal saat pertama kali jalan (`WHATSAPP_PRINT_QR=true`).
- Session tersimpan di `auth/` sebagai file JSON multi-key; tetap ada setelah restart.
- Logout / session rusak (`401`/`500`) tidak auto-reconnect: hapus `auth/` lalu restart.
- Hanya satu proses boleh memegang session; dua proses → `440 connection replaced`.

## Catatan

- Session WhatsApp disimpan di `auth/` (git-ignored), bukan DB.
- `logs/` belum dipakai; logger menulis ke stdout.
- Rate limit in-memory per proses; pindah ke Redis kalau nanti multi-instance.
