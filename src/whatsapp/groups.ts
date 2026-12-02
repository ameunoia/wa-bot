import type { GroupMetadata, WASocket } from '@whiskeysockets/baileys';

export type GroupSummary = {
  id: string;
  name: string;
  memberCount: number;
  /** true = hanya admin yang boleh kirim pesan */
  announceOnly: boolean;
  /** true = hanya admin yang boleh ubah setting grup */
  restricted: boolean;
  createdAt: string | null;
};

const GROUP_JID_PATTERN = /^\d[\d-]*@g\.us$/;

export function isGroupJid(jid: string): boolean {
  return GROUP_JID_PATTERN.test(jid);
}

export function toGroupSummary(meta: GroupMetadata): GroupSummary {
  return {
    id: meta.id,
    name: meta.subject?.trim() || meta.id,
    memberCount: meta.size ?? meta.participants?.length ?? 0,
    announceOnly: meta.announce === true,
    restricted: meta.restrict === true,
    createdAt: meta.creation ? new Date(meta.creation * 1000).toISOString() : null,
  };
}

/** Daftar grup yang diikuti session bot, diurutkan berdasarkan nama. */
export async function listGroups(socket: WASocket): Promise<GroupSummary[]> {
  const participated = await socket.groupFetchAllParticipating();

  return Object.values(participated)
    .filter((meta) => isGroupJid(meta.id))
    .map(toGroupSummary)
    .sort((a, b) => a.name.localeCompare(b.name));
}
