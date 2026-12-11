import { z } from 'zod';

export const envSchema = z.object({
  // Application
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  PORT: z.coerce.number().int().min(1).max(65535).default(4000),

  // Frontend
  WEB_ORIGIN: z.string().url(),

  // Database
  DATABASE_URL: z.string().url(),

  // Authentication
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(168),

  // AI Provider
  AI_PROVIDER: z.enum(['groq']).default('groq'),

  // Groq API
  GROQ_API_KEY: z.string().min(1),

  GROQ_MODEL: z.string().min(1).default('openai/gpt-oss-120b'),

  // AI Review Settings
  AI_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),

  AI_REQUEST_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .max(300000)
    .default(60000),

  AI_MAX_OUTPUT_TOKENS: z.coerce
    .number()
    .int()
    .min(256)
    .max(32768)
    .default(8192),
});

export function validate(config: Record<string, unknown>) {
  return envSchema.parse(config);
}
