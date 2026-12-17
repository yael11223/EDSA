import { z } from 'zod';

const port = z.coerce.number().int().min(1).max(65535);
const origin = z.string().refine((value) => {
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol) && parsed.origin === value;
  } catch {
    return false;
  }
});

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9.:-]+$/)
    .default('127.0.0.1'),
  PORT: port.default(3000),
  DB_HOST: z.string().trim().min(1).default('127.0.0.1'),
  DB_PORT: port.default(3306),
  DB_NAME: z.string().trim().min(1).default('EDSA'),
  DB_USER: z.string().trim().default(''),
  DB_PASSWORD: z.string().default(''),
  DB_CONNECTION_LIMIT: z.coerce.number().int().min(1).max(100).default(10),
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    )
    .pipe(z.array(origin)),
  API_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).max(86400000).default(900000),
  API_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(100000).default(100),
  REQUEST_BODY_LIMIT: z.enum(['16kb', '32kb', '64kb', '100kb', '1mb']).default('16kb'),
});

export function parseEnv(source) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map((issue) => issue.path[0]))];
    // Zod puede incluir valores recibidos en sus errores: mostrar sólo nombres de variables.
    const error = new Error(`Variables de entorno inválidas: ${fields.join(', ')}.`);
    error.code = 'INVALID_ENVIRONMENT';
    throw error;
  }
  return Object.freeze(result.data);
}
