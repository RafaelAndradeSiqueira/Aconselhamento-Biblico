import { z } from 'zod';

const flag = () => z.enum(['true', 'false']).transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  API_PORT: z.coerce.number().int().positive(),
  DATABASE_URL: z.string().min(1),
  OPENROUTER_API_KEY: z.string(),
  OPENROUTER_BASE_URL: z.url(),
  OPENROUTER_MODEL: z.string().min(1),
  OPENROUTER_APP_TITLE: z.string().min(1),
  OPENROUTER_HTTP_REFERER: z.string(),
  OPENROUTER_FALLBACK_MODELS: z.string(),
  OPENROUTER_EXTRA_MODELS: z.string(),
  LLM_TEMPERATURE: z.coerce.number().min(0).max(2),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive(),
  LLM_MAX_RETRIES: z.coerce.number().int().min(0),
  LLM_STRUCTURED_STRATEGY: z.enum(['provider', 'tool']),
  EMBEDDINGS_MODEL: z.string().min(1),
  EMBEDDINGS_DIMENSIONS: z.coerce.number().int().positive(),
  EMBEDDINGS_TIMEOUT_MS: z.coerce.number().int().positive(),
  APP_URL: z.url(),
  DATA_ENCRYPTION_KEY: z.string().min(1),
  SESSION_TTL_DAYS: z.coerce.number().int().positive(),
  COOKIE_SECURE: flag(),
  TERMS_VERSION: z.string().min(1),
  CONTACT_EMAIL: z.string(),
  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().positive(),
  SMTP_SECURE: flag(),
  SMTP_USER: z.string(),
  SMTP_PASS: z.string(),
  MAIL_FROM: z.string().min(1),
  DAILY_CONVERSATION_LIMIT: z.coerce.number().int().positive(),
  MONTHLY_TOKEN_CAP: z.coerce.number().int().positive(),
  MONTHLY_BUDGET_USD: z.coerce.number().nonnegative(),
  LLM_PRICE_INPUT_PER_MTOK: z.coerce.number().nonnegative(),
  LLM_PRICE_OUTPUT_PER_MTOK: z.coerce.number().nonnegative(),
  COUNSELING_CONCURRENCY: z.coerce.number().int().positive(),
});

export type Env = z.infer<typeof envSchema>;

const ENV_KEYS = Object.keys(envSchema.shape) as Array<keyof Env>;

export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const missing = ENV_KEYS.filter((key) => source[key] === undefined);

  if (missing.length) throw new Error(`Variáveis ausentes no .env (veja o .env.example): ${missing.join(', ')}`);

  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');

    throw new Error(`Variáveis de ambiente inválidas: ${issues}`);
  }

  return parsed.data;
}
