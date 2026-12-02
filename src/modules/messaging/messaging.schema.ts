import { z } from 'zod';
import { isGroupJid } from '../../whatsapp/groups.js';

export const sendMessageSchema = z.object({
  groupId: z
    .string()
    .trim()
    .refine(isGroupJid, { message: 'groupId harus JID grup WhatsApp, contoh: 1234567890-1234567890@g.us' }),
  message: z
    .string()
    .trim()
    .min(1, 'message tidak boleh kosong')
    .max(4096, 'message maksimal 4096 karakter'),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
