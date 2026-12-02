# Build WhatsApp Group Messaging Bot (MVP)

Bertindaklah sebagai Senior Backend Engineer yang berpengalaman dengan Node.js, TypeScript, Hono.js, dan Baileys.

Saya ingin membuat sebuah standalone WhatsApp Bot yang bertugas menerima request HTTP dan mengirim pesan teks ke grup WhatsApp internal perusahaan.

Fokus utama versi pertama adalah memastikan bot dapat terkoneksi ke WhatsApp dan berhasil mengirim pesan ke grup.

Jangan mengimplementasikan fitur yang belum dibutuhkan.

---

## 1. Technology Stack

Gunakan:

| Komponen        | Teknologi               |
| --------------- | ----------------------- |
| Runtime         | Node.js 24 LTS          |
| Language        | TypeScript              |
| HTTP Framework  | Hono.js                 |
| WhatsApp Client | @whiskeysockets/baileys |
| Package Manager | npm                     |
| Validation      | Zod                     |
| Logging         | Pino                    |
| QR Code         | qrcode                  |

Ketentuan:

- Gunakan npm saja.
- Gunakan TypeScript strict mode.
- Gunakan package-lock.json.
- Pilih dependency stable yang kompatibel dengan Node.js 24.
- Jangan menggunakan Bun, pnpm, atau Yarn.

Jangan menggunakan:

- Database.
- Redis.
- ORM.
- Docker.
- Docker Compose.
- Dokploy.
- Socket.IO.
- Message broker.

---

## 2. Core Features

### A. WhatsApp Connection

Implementasikan:

- QR Code authentication.
- Persistent WhatsApp session.
- Connection state monitoring.
- Automatic reconnect.
- Logout handling.
- Graceful shutdown.

Ketentuan:

- Hanya menggunakan satu WhatsApp session.
- Jangan membuat socket baru ketika koneksi sebelumnya masih aktif.
- Hindari reconnect loop.
- Simpan session di folder `auth/`.
- Session harus tetap tersedia setelah aplikasi restart.
- Jangan mencetak credentials atau session secrets ke log.

Gunakan mekanisme authentication state yang sesuai dengan versi Baileys yang digunakan. Jelaskan trade-off penyimpanan session yang dipilih.

### B. Group Management

Implementasikan:

- Mengambil daftar grup WhatsApp.
- Mendapatkan Group JID.
- Menampilkan nama grup.
- Menampilkan informasi dasar grup jika tersedia.

Bot hanya digunakan untuk 1–2 grup internal perusahaan.

Tidak perlu mendukung broadcast ke nomor individual.

### C. Send Message

Bot harus bisa mengirim pesan teks ke grup WhatsApp.

Contoh:

```json
{
  "groupId": "GROUP_JID",
  "message": "Halo, ini pesan dari WhatsApp Bot."
}
```

Pengiriman harus dilakukan menggunakan Baileys.

Pastikan:

- WhatsApp harus terkoneksi sebelum pengiriman.
- Group JID divalidasi.
- Pesan tidak boleh kosong.
- Error pengiriman ditangani dengan baik.
- Hasil pengiriman dicatat melalui logger.

---

## 3. HTTP REST API

Gunakan Hono.js.

Buat endpoint berikut:

### Health Check

`GET /health`

Contoh response:

```json
{
  "success": true,
  "data": {
    "service": "running",
    "whatsapp": "connected"
  }
}
```

### WhatsApp Status

`GET /api/whatsapp/status`

Mengembalikan status koneksi WhatsApp.

### WhatsApp QR

`GET /api/whatsapp/qr`

Menampilkan QR Code apabila bot membutuhkan autentikasi.

Ketentuan:

- Endpoint harus dilindungi API Key.
- QR hanya tersedia ketika proses autentikasi dibutuhkan.
- Jangan mengekspos QR secara publik.

### Get Groups

`GET /api/whatsapp/groups`

Mengembalikan daftar grup WhatsApp yang dapat diakses oleh session bot.

Contoh response:

```json
{
  "success": true,
  "data": [
    {
      "id": "GROUP_JID",
      "name": "Internal Development"
    }
  ]
}
```

### Send Group Message

`POST /api/whatsapp/send-message`

Request:

```json
{
  "groupId": "GROUP_JID",
  "message": "Halo, ini pesan percobaan."
}
```

Contoh response berhasil:

```json
{
  "success": true,
  "message": "Message sent successfully."
}
```

Gunakan HTTP status code yang sesuai untuk setiap kondisi.

---

## 4. Security

Implementasikan:

- API Key authentication untuk endpoint internal.
- Environment variable validation menggunakan Zod.
- Request validation menggunakan Zod.
- Basic rate limiting.
- Proteksi endpoint QR.
- Jangan hardcode API Key.
- Jangan mengekspos WhatsApp credentials.

API Key disimpan di `.env`.

---

## 5. Project Structure

Gunakan struktur sederhana dan modular seperti berikut:

```text
task-report-bot/
├── src/
│   ├── config/
│   │   └── env.ts
│   ├── whatsapp/
│   │   ├── client.ts
│   │   ├── connection.ts
│   │   ├── auth.ts
│   │   └── groups.ts
│   ├── modules/
│   │   └── messaging/
│   │       ├── messaging.controller.ts
│   │       ├── messaging.service.ts
│   │       └── messaging.schema.ts
│   ├── middleware/
│   │   └── auth.middleware.ts
│   ├── app.ts
│   └── index.ts
├── auth/
├── logs/
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

Struktur boleh disesuaikan jika ada pendekatan yang lebih baik. Jangan membuat abstraksi yang tidak diperlukan.

---

## 6. Environment Variables

Buat `.env.example`:

```env
NODE_ENV=development
PORT=3001

BOT_API_KEY=change-this-secret

WHATSAPP_SESSION_PATH=./auth
WHATSAPP_PRINT_QR=true
```

Tambahkan konfigurasi lain jika memang diperlukan.

Pastikan:

- `.env` tidak masuk Git.
- Folder `auth/` tidak masuk Git.
- Session WhatsApp tetap tersimpan di filesystem.

---

## 7. NPM Scripts

Siapkan:

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run typecheck`
- `npm run lint`

Gunakan npm untuk seluruh instalasi dan pengelolaan dependency.

---

## 8. Development Guidelines

- Gunakan TypeScript strict mode.
- Hindari penggunaan `any`.
- Pisahkan HTTP handler dari WhatsApp business logic.
- Gunakan error handling yang konsisten.
- Hindari overengineering.
- Jangan menambahkan database.
- Jangan menambahkan fitur laporan atau scheduler.
- Jangan membuat integrasi ke aplikasi manajemen task terlebih dahulu.
- Jangan membuat queue kompleks untuk MVP ini.
- Pastikan hanya ada satu proses yang mengelola WhatsApp session.

Perlu diingat bahwa Baileys merupakan integrasi tidak resmi melalui protokol WhatsApp Web. Penggunaan ini memiliki risiko pembatasan akun dan tidak menjamin bebas dari pemblokiran. Gunakan nomor khusus dan batasi pengiriman ke grup internal yang memang dituju.

---

## 9. Implementation Steps

Kerjakan secara bertahap:

### Phase 1 — Project Setup

- Inisialisasi project.
- Setup TypeScript.
- Install dependency menggunakan npm.
- Setup environment configuration.
- Setup logger.

### Phase 2 — WhatsApp Connection

- Implementasi Baileys.
- QR authentication.
- Persistent session.
- Connection monitoring.
- Reconnect handling.
- Graceful shutdown.

Target: bot berhasil terkoneksi ke WhatsApp.

### Phase 3 — Group Management

- Mengambil daftar grup.
- Mendapatkan Group JID.
- Menampilkan nama grup.

Target: bot berhasil membaca daftar grup WhatsApp.

### Phase 4 — Send Message

- Implementasi Hono.
- API Key middleware.
- Health endpoint.
- WhatsApp status endpoint.
- QR endpoint.
- Get groups endpoint.
- Send message endpoint.

Target: saya bisa mengirim HTTP request dan bot berhasil mengirim pesan teks ke grup WhatsApp.

---

## 10. Initial Instruction

Mulai implementasi dari Phase 1.

Sebelum coding:

1. Jelaskan arsitektur sederhana yang akan digunakan.
2. Jelaskan dependency dan versi yang dipilih.
3. Jelaskan mekanisme authentication dan penyimpanan session.
4. Buat struktur project.
5. Implementasikan Phase 1.

Setelah Phase 1 selesai, berikan instruksi pengujian sebelum melanjutkan ke Phase berikutnya.

Jangan langsung mengimplementasikan seluruh phase sekaligus.

**Target akhir MVP: WhatsApp Bot berhasil terkoneksi dan dapat menerima HTTP request untuk mengirim pesan teks ke grup WhatsApp internal.**
