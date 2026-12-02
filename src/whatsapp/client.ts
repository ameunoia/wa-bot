import {
  Browsers,
  fetchLatestBaileysVersion,
  makeWASocket,
  type AuthenticationState,
  type WAVersion,
  type WASocket,
} from '@whiskeysockets/baileys';
import { logger as rootLogger } from '../config/logger.js';

const baileysLogger = rootLogger.child({ mod: 'baileys' }, { level: 'warn' });

export async function resolveVersion(): Promise<WAVersion | undefined> {
  try {
    const { version } = await fetchLatestBaileysVersion();
    return version;
  } catch (error) {
    // Offline start: biarkan Baileys pakai versi bawaan paket.
    rootLogger.warn({ err: error }, 'Gagal fetch versi WhatsApp Web, pakai default');
    return undefined;
  }
}

export function createWhatsAppClient(
  auth: AuthenticationState,
  version: WAVersion | undefined,
): WASocket {
  return makeWASocket({
    auth,
    version,
    logger: baileysLogger,
    browser: Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: false,
    syncFullHistory: false,
    generateHighQualityLinkPreview: false,
    // Retry pesan gagal butuh store pesan; MVP tidak menyimpannya.
    getMessage: async () => undefined,
  });
}
