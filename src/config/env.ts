import { z } from 'zod';

const booleanish = z
  .enum(['true', 'false', '1', '0'])
  .default('true')
  .transform((v) => v === 'true' || v === '1');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  BOT_API_KEY: z
    .string()
    .min(16, 'BOT_API_KEY must be at least 16 characters long'),
  WHATSAPP_SESSION_PATH: z.string().min(1).default('./auth'),
  WHATSAPP_PRINT_QR: booleanish,
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Print only paths/messages: env values may contain secrets.
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');
  console.error(`Invalid environment configuration:\n${details}`);
  process.exit(1);
}

export const env = Object.freeze(parsed.data);
export const isDev = env.NODE_ENV === 'development';
