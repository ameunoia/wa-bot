import type { GroupMetadata } from '@whiskeysockets/baileys';
import { isGroupJid, toGroupSummary } from './groups.js';

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`FAIL: ${msg}`);
}

assert(isGroupJid('120363021234567890@g.us'), 'JID grup modern valid');
assert(isGroupJid('628123456789-1600000000@g.us'), 'JID grup lama valid');
assert(!isGroupJid('628123456789@s.whatsapp.net'), 'JID personal ditolak');
assert(!isGroupJid('120363021234567890@g.us\n'), 'newline ditolak');
assert(!isGroupJid(''), 'string kosong ditolak');

const summary = toGroupSummary({
  id: '120363021234567890@g.us',
  owner: undefined,
  subject: '  Internal Development  ',
  size: 12,
  creation: 1_700_000_000,
  announce: true,
  restrict: false,
  participants: [],
} as GroupMetadata);

assert(summary.name === 'Internal Development', 'nama di-trim');
assert(summary.memberCount === 12, 'memberCount dari size');
assert(summary.announceOnly === true, 'announceOnly');
assert(summary.restricted === false, 'restricted');
assert(summary.createdAt === new Date(1_700_000_000 * 1000).toISOString(), 'createdAt ISO');

const noSubject = toGroupSummary({
  id: '120363021234567891@g.us',
  owner: undefined,
  subject: '   ',
  participants: [{ id: 'a@s.whatsapp.net' }, { id: 'b@s.whatsapp.net' }],
} as GroupMetadata);

assert(noSubject.name === '120363021234567891@g.us', 'nama fallback ke JID');
assert(noSubject.memberCount === 2, 'memberCount fallback ke participants');
assert(noSubject.createdAt === null, 'createdAt null tanpa creation');

console.log('groups policy OK');
