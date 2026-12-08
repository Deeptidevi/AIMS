import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env first, then backend/.env if present (without overriding explicit env vars)
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const booleanFromEnv = z
  .enum(["true", "false", "1", "0"])
  .transform((v) => v === "true" || v === "1");

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    FRONTEND_URL: z.string().url().default("http://localhost:5173"),
    CORS_ORIGINS: z.string().default("http://localhost:5173"),
    DATABASE_URL: z
      .string()
      .min(1, "DATABASE_URL is required")
      .refine(
        (val) => val.startsWith("postgresql://") || val.startsWith("postgres://"),
        "DATABASE_URL must be a valid PostgreSQL connection URI",
      ),
    DIRECT_URL: z
      .string()
      .refine(
        (val) => !val || val.startsWith("postgresql://") || val.startsWith("postgres://"),
        "DIRECT_URL must be a valid PostgreSQL connection URI",
      )
      .optional(),
    AUTH_SESSION_SECRET: z
      .string()
      .min(32, "AUTH_SESSION_SECRET must be at least 32 characters"),
    AUTH_COOKIE_NAME: z.string().min(1).default("aim_session"),
    AUTH_SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(12),
    BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
    COOKIE_SECURE: booleanFromEnv.default("false"),
    COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
    HR_TOKEN_ENCRYPTION_KEY: z.string().min(32).optional(),
    HR_STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
    HR_LOCAL_STORAGE_DIR: z.string().min(1).default("storage/hr-private"),
    HR_S3_BUCKET: z.string().optional(),
    HR_S3_REGION: z.string().optional(),
    HR_S3_ENDPOINT: z.string().optional(),
    HR_S3_ACCESS_KEY_ID: z.string().optional(),
    HR_S3_SECRET_ACCESS_KEY: z.string().optional(),
    GOOGLE_OAUTH_CLIENT_ID: z.string().optional(),
    GOOGLE_OAUTH_CLIENT_SECRET: z.string().optional(),
    GOOGLE_OAUTH_REDIRECT_URI: z.string().url().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === "production" && !data.COOKIE_SECURE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["COOKIE_SECURE"],
        message: "COOKIE_SECURE must be true in production",
      });
    }
    if (data.COOKIE_SAME_SITE === "none" && !data.COOKIE_SECURE) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["COOKIE_SAME_SITE"],
        message: "COOKIE_SAME_SITE=none requires COOKIE_SECURE=true",
      });
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

export function parseEnv(rawEnv: NodeJS.ProcessEnv): AppEnv {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }
  return parsed.data;
}

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}
