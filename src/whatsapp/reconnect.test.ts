import { DisconnectReason } from '@whiskeysockets/baileys';
import { decideReconnect } from './reconnect.js';

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`FAIL: ${msg}`);
}

const restart = decideReconnect(DisconnectReason.restartRequired, 3);
assert(restart.action === 'reconnect' && restart.delayMs === 0, '515 reconnect langsung');

assert(decideReconnect(DisconnectReason.loggedOut, 0).action === 'stop', '401 stop');
assert(decideReconnect(DisconnectReason.connectionReplaced, 0).action === 'stop', '440 stop');
assert(decideReconnect(DisconnectReason.badSession, 0).action === 'stop', '500 stop');
assert(decideReconnect(undefined, 0).action === 'reconnect', 'statusCode kosong -> reconnect');

const first = decideReconnect(DisconnectReason.connectionLost, 0);
const capped = decideReconnect(DisconnectReason.connectionLost, 99);
assert(first.action === 'reconnect' && first.delayMs === 1_000, 'attempt 0 backoff 1s');
assert(capped.action === 'reconnect' && capped.delayMs === 60_000, 'attempt tinggi di-cap 60s');

console.log('reconnect policy OK');
