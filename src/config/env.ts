import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5050),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/mobicare_ai'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('mobicare-dev-secret-change-in-production'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  ANTHROPIC_API_KEY: z.string().optional().default(''),
  ANTHROPIC_MODEL: z.string().default('claude-3-5-sonnet-latest'),
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().default(10),
  DEMO_MODE: z.string().optional(),
  VOICE_STT_URL: z.string().optional().default(''),
  VOICE_TTS_URL: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

export const env = {
  ...data,
  isProd: data.NODE_ENV === 'production',
  isDev: data.NODE_ENV === 'development',
  uploadDirAbsolute: path.resolve(process.cwd(), data.UPLOAD_DIR),
  maxUploadBytes: data.MAX_UPLOAD_SIZE_MB * 1024 * 1024,
  corsOrigins: data.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
  demoMode: data.DEMO_MODE === 'true' || (data.NODE_ENV === 'development' && data.DEMO_MODE !== 'false'),
};
