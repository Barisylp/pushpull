import 'dotenv/config';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import { DEFAULT_FILE_TTL_MS } from '@pushpull/shared';

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PUBLIC_URL: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v.replace(/\/+$/, '') : null)),
  CORS_ORIGIN: z
    .string()
    .trim()
    .default('http://localhost:5173'),
  UPLOAD_DIR: z
    .string()
    .trim()
    .optional()
    .transform((v) =>
      v && v.length > 0 ? path.resolve(v) : path.join(os.tmpdir(), 'pushpull-uploads'),
    ),
  FILE_TTL_MS: z.coerce.number().int().min(60_000).default(DEFAULT_FILE_TTL_MS),
  CLIENT_DIST_DIR: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? path.resolve(v) : null)),
});

export const env = envSchema.parse(process.env);
