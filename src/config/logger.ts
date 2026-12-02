import { pino } from 'pino';
import { env, isDev } from './env.js';

// ponytail: stdout only, no logs/ file sink — add pino.destination/rotating file
// when you actually need log retention (container/dev logs cover the MVP).
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      '*.authorization',
      'req.headers.authorization',
      'req.headers["x-api-key"]',
      'creds',
      'creds.*',
      'keys',
      'keys.*',
    ],
    censor: '[redacted]',
  },
  ...(isDev
    ? {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'SYS:HH:MM:ss' },
        },
      }
    : {}),
});
