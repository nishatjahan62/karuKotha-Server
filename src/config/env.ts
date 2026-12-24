import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    CORS_ORIGIN: z.string().default('*'),
    DATABASE_URL: z.url(),
    DIRECT_URL: z.url(),
    CLOUDINARY_CLOUD_NAME: z.string().min(1),
CLOUDINARY_API_KEY: z.string().min(1),
CLOUDINARY_API_SECRET: z.string().min(1),
STRIPE_SECRET_KEY: z.string().min(1),
STRIPE_WEBHOOK_SECRET: z.string().min(1),
STRIPE_CURRENCY: z.enum(['bdt', 'usd']).default('bdt'),

    // Signs login tokens — must be a long random string (32+ characters)
    JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
    // How long a login token stays valid, e.g. 15m, 12h, 7d (defaults to 15m)
    JWT_EXPIRES_IN: z
      .string()
      .regex(
        /^\d+[smhd]$/,
        'must be a number followed by s, m, h, or d (e.g. 15m)',
      )
      .default('15m'),
    // Where the frontend runs — OAuth redirects and links point here
    FRONTEND_URL: z.url().default('http://localhost:3001'),
    // Google login is optional — leave all three empty to disable it
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    GOOGLE_REDIRECT_URI: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    // If any Google variable is set, all three are required (no half-configured Google)
    const googleValues = {
      GOOGLE_CLIENT_ID: data.GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET: data.GOOGLE_CLIENT_SECRET,
      GOOGLE_REDIRECT_URI: data.GOOGLE_REDIRECT_URI,
    };
    const isSet = (value: string | undefined): boolean => Boolean(value);
    const anyGoogleSet = Object.values(googleValues).some(isSet);

    if (anyGoogleSet) {
      for (const [key, value] of Object.entries(googleValues)) {
        if (!isSet(value)) {
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: `Google OAuth is partially configured — ${key} is required when any Google variable is set`,
          });
        }
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:');
  for (const issue of parsed.error.issues) {
    const key = issue.path.join('.') || '(root)';
    console.error(`  ${key}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
