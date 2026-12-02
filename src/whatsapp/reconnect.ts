import { DisconnectReason } from '@whiskeysockets/baileys';

export type WaStatus =
  | 'idle'
  | 'connecting'
  | 'qr'
  | 'connected'
  | 'disconnected'
  | 'logged-out'
  | 'stopped';


export type ReconnectDecision =
  | { action: 'reconnect'; delayMs: number; reason: string }
  | { action: 'stop'; status: WaStatus; reason: string };

/** Backoff bertingkat: hindari reconnect loop saat jaringan/WhatsApp bermasalah. */
const BACKOFF_MS = [1_000, 2_000, 5_000, 10_000, 30_000, 60_000] as const;

export function decideReconnect(
  statusCode: number | undefined,
  attempt: number,
): ReconnectDecision {
  const delayMs = BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)] ?? 60_000;

  switch (statusCode) {
    case DisconnectReason.loggedOut:
      return {
        action: 'stop',
        status: 'logged-out',
        reason: 'perangkat logout (401); hapus folder auth/ lalu restart',
      };
    case DisconnectReason.badSession:
      return {
        action: 'stop',
        status: 'logged-out',
        reason: 'session rusak (500); hapus folder auth/ lalu restart',
      };
    case DisconnectReason.multideviceMismatch:
      return { action: 'stop', status: 'logged-out', reason: 'multidevice mismatch (411)' };
    case DisconnectReason.connectionReplaced:
      return {
        action: 'stop',
        status: 'disconnected',
        reason: 'koneksi digantikan session lain (440); hanya boleh satu proses',
      };
    case DisconnectReason.forbidden:
      return { action: 'stop', status: 'disconnected', reason: 'forbidden (403)' };
    case DisconnectReason.restartRequired:
      return { action: 'reconnect', delayMs: 0, reason: 'restart required (515)' };
    default:
      return {
        action: 'reconnect',
        delayMs,
        reason: `koneksi terputus (${statusCode ?? 'unknown'})`,
      };
  }
}

