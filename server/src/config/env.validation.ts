import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  PORT: z.coerce.number().int().min(1).max(65535).default(4000),

  WEB_ORIGIN: z.string().url(),

  DATABASE_URL: z.string().url(),

  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(168),
});

export function validate(config: Record<string, unknown>) {
  return envSchema.parse(config);
}
