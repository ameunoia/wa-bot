import { mkdir } from 'node:fs/promises';
import {
  makeCacheableSignalKeyStore,
  useMultiFileAuthState,
  type AuthenticationState,
} from '@whiskeysockets/baileys';
import type { Logger } from 'pino';
import { logger as rootLogger } from '../config/logger.js';

export type AuthState = {
  state: AuthenticationState;
  saveCreds: () => Promise<void>;
};

/**
 * Session disimpan sebagai file JSON per key di `auth/` (multi-file auth state).
 * Trade-off: tanpa DB/Redis sesuai spec, tapi tidak atomic seperti SQLite —
 * crash saat tulis bisa merusak satu key, sehingga koneksi minta QR ulang.
 */
export async function createAuthState(sessionPath: string): Promise<AuthState> {
  await mkdir(sessionPath, { recursive: true, mode: 0o700 });

  const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
  const keysLogger = rootLogger.child({ mod: 'signal-keys' }, { level: 'silent' });

  return {
    state: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, keysLogger),
    },
    saveCreds,
  };
}

export function authLogger(): Logger {
  return rootLogger.child({ mod: 'auth' });
}
