import type { ConnectionState, WASocket } from '@whiskeysockets/baileys';
import { setTimeout as sleep } from 'node:timers/promises';
import QRCode from 'qrcode';
import { env } from '../config/env.js';
import { logger as rootLogger } from '../config/logger.js';
import { createAuthState } from './auth.js';
import { createWhatsAppClient, resolveVersion } from './client.js';
import { decideReconnect, type WaStatus } from './reconnect.js';

const log = rootLogger.child({ mod: 'connection' });

type StatusSnapshot = {
  status: WaStatus;
  qr: string | null;
  attempts: number;
  jid: string | null;
};

class WhatsAppConnection {
  #socket: WASocket | null = null;
  #status: WaStatus = 'idle';
  #qr: string | null = null;
  #attempts = 0;
  #timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly sessionPath: string,
    private readonly printQr: boolean,
  ) {}

  snapshot(): StatusSnapshot {
    return {
      status: this.#status,
      qr: this.#status === 'qr' ? this.#qr : null,
      attempts: this.#attempts,
      jid: this.#socket?.user?.id ?? null,
    };
  }

  isConnected(): boolean {
    return this.#status === 'connected' && this.#socket !== null;
  }

  getSocket(): WASocket | null {
    return this.#socket;
  }

  /** Tunggu sampai terhubung; melempar error kalau stop/logout/timeout. */
  async waitForConnected(timeoutMs = 30_000): Promise<WASocket> {
    const deadline = Date.now() + timeoutMs;

    while (!this.isConnected()) {
      if (this.#status === 'stopped' || this.#status === 'logged-out' || this.#status === 'disconnected') {
        throw new Error(`WhatsApp tidak terhubung (status: ${this.#status})`);
      }
      if (Date.now() > deadline) {
        throw new Error('Timeout menunggu koneksi WhatsApp');
      }
      await sleep(500);
    }

    if (!this.#socket) throw new Error('WhatsApp tidak terhubung');
    return this.#socket;
  }

  async start(): Promise<void> {
    if (this.#socket || this.#timer) {
      log.debug('start() diabaikan: koneksi sudah berjalan');
      return;
    }
    this.#attempts = 0;
    await this.#connect();
  }

  async stop(): Promise<void> {
    if (this.#timer) {
      clearTimeout(this.#timer);
      this.#timer = null;
    }
    const socket = this.#socket;
    this.#socket = null;
    this.#qr = null;
    this.#setStatus('stopped');

    if (socket) {
      try {
        socket.ev.removeAllListeners('connection.update');
        socket.ev.removeAllListeners('creds.update');
        await socket.end(undefined);
      } catch (error) {
        log.debug({ err: error }, 'Error saat menutup socket (diabaikan)');
      }
    }
  }

  async #connect(): Promise<void> {
    this.#setStatus('connecting');

    try {
      const { state, saveCreds } = await createAuthState(this.sessionPath);

      const version = await resolveVersion();
      const socket = createWhatsAppClient(state, version);
      this.#socket = socket;

      socket.ev.on('creds.update', () => {
        void saveCreds().catch((error: unknown) => {
          log.error({ err: error }, 'Gagal menyimpan credentials');
        });
      });

      socket.ev.on('connection.update', (update) => {
        void this.#onUpdate(socket, update);
      });
    } catch (error) {
      log.error({ err: error }, 'Gagal membuat koneksi WhatsApp');
      this.#scheduleReconnect(undefined);
    }
  }

  async #onUpdate(socket: WASocket, update: Partial<ConnectionState>): Promise<void> {
    if (socket !== this.#socket) return; // update dari socket lama

    if (update.qr) {
      this.#qr = update.qr;
      this.#setStatus('qr');
      if (this.printQr) await this.#printQr(update.qr);
    }

    if (update.connection === 'open') {
      this.#attempts = 0;
      this.#qr = null;
      this.#setStatus('connected');
      log.info({ jid: socket.user?.id, name: socket.user?.name }, 'WhatsApp terhubung');
      return;
    }

    if (update.connection === 'close') {
      const statusCode = extractStatusCode(update.lastDisconnect?.error);
      this.#qr = null;
      await this.#detach();
      this.#scheduleReconnect(statusCode);
    }
  }

  async #detach(): Promise<void> {
    const socket = this.#socket;
    this.#socket = null;
    if (!socket) return;
    try {
      socket.ev.removeAllListeners('connection.update');
      socket.end(undefined);
    } catch (error) {
      log.debug({ err: error }, 'Error saat menutup socket lama (diabaikan)');
    }
  }

  #scheduleReconnect(statusCode: number | undefined): void {
    const decision = decideReconnect(statusCode, this.#attempts);

    if (decision.action === 'stop') {
      this.#setStatus(decision.status);
      log.error({ statusCode }, `Berhenti: ${decision.reason}`);
      return;
    }

    if (this.#timer) return; // sudah ada jadwal reconnect

    this.#attempts += 1;
    log.warn(
      { statusCode, attempt: this.#attempts, delayMs: decision.delayMs },
      `Akan reconnect: ${decision.reason}`,
    );

    this.#timer = setTimeout(() => {
      this.#timer = null;
      void this.#connect();
    }, decision.delayMs);
  }

  async #printQr(qr: string): Promise<void> {
    try {
      const rendered = await QRCode.toString(qr, { type: 'terminal', small: true });
      process.stdout.write(`\n${rendered}\n`);
    } catch (error) {
      log.error({ err: error }, 'Gagal render QR ke terminal');
    }
  }

  #setStatus(status: WaStatus): void {
    if (this.#status === status) return;
    this.#status = status;
    log.info({ status }, 'Status WhatsApp berubah');
  }
}

function extractStatusCode(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const output = (error as { output?: { statusCode?: unknown } }).output;
  const statusCode = output?.statusCode;
  return typeof statusCode === 'number' ? statusCode : undefined;
}

export const whatsapp = new WhatsAppConnection(
  env.WHATSAPP_SESSION_PATH,
  env.WHATSAPP_PRINT_QR,
);
