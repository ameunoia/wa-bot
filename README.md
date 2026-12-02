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

| Script            | Isi                                              |
| ----------------- | ------------------------------------------------ |
| `npm run dev`     | `node --watch` + tsx, load `.env`                |
| `npm run build`   | `tsc` → `dist/`                                  |
| `npm start`       | jalankan `dist/index.js`                         |
| `npm run typecheck` | `tsc --noEmit`                                 |
| `npm run lint`    | alias `tsc --noEmit` (belum ada ESLint)          |
| `npm test`        | `node --test` untuk `src/**/*.test.ts`           |

## Status

- Phase 1 (setup, env, logger) — selesai.
- Phase 2 (koneksi Baileys: QR, session `auth/`, status, reconnect, shutdown) — selesai.
- Phase 3 (daftar grup) — belum.
- Phase 4 (HTTP API) — belum.

## WhatsApp session

- Scan QR di terminal saat pertama kali jalan (`WHATSAPP_PRINT_QR=true`).
- Session tersimpan di `auth/` sebagai file JSON multi-key; tetap ada setelah restart.
- Logout / session rusak (`401`/`500`) tidak auto-reconnect: hapus `auth/` lalu restart.
- Hanya satu proses boleh memegang session; dua proses → `440 connection replaced`.

## Catatan

- Session WhatsApp disimpan di `auth/` (git-ignored), bukan DB.
- `logs/` belum dipakai; logger menulis ke stdout.
- Hanya satu proses boleh memegang session WhatsApp.
