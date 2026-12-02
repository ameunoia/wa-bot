import { timingSafeEqual } from 'node:crypto';
import type { MiddlewareHandler } from 'hono';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const expectedKey = Buffer.from(env.BOT_API_KEY);

function extractKey(headerApiKey: string | undefined, authorization: string | undefined): string | null {
  if (headerApiKey) return headerApiKey.trim();

  const bearer = authorization?.match(/^Bearer\s+(.+)$/i);
  return bearer?.[1]?.trim() ?? null;
}

function safeEqual(candidate: string): boolean {
  const given = Buffer.from(candidate);
  if (given.length !== expectedKey.length) return false;
  return timingSafeEqual(given, expectedKey);
}

/** Endpoint internal: wajib header `x-api-key` atau `Authorization: Bearer <key>`. */
export const apiKeyAuth: MiddlewareHandler = async (c, next) => {
  const key = extractKey(c.req.header('x-api-key'), c.req.header('authorization'));

  if (!key || !safeEqual(key)) {
    logger.warn({ path: c.req.path, method: c.req.method }, 'API key tidak valid');
    return c.json({ success: false, error: 'Unauthorized' }, 401);
  }

  await next();
};
