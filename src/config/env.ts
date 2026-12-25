import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
  CORS_ORIGINS: z.string().default("http://localhost:5173"),
  DATABASE_URL: z.string().url().optional(),
});

export function parseConfig(environment: NodeJS.ProcessEnv = process.env) {
  const result = environmentSchema.safeParse(environment);
  if (!result.success) {
    throw new Error(
      `Invalid environment configuration: ${result.error.issues.map((issue) => issue.path.join(".")).join(", ")}`,
    );
  }

  const parsed = result.data;
  const corsOrigins = parsed.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const hasInvalidOrigin = corsOrigins.some((origin) => {
    try {
      const parsedOrigin = new URL(origin);
      return (
        origin === "*" ||
        !["http:", "https:"].includes(parsedOrigin.protocol) ||
        parsedOrigin.origin !== origin ||
        parsedOrigin.username !== "" ||
        parsedOrigin.password !== ""
      );
    } catch {
      return true;
    }
  });
  if (hasInvalidOrigin) {
    throw new Error("CORS_ORIGINS must contain only explicit HTTP(S) origins");
  }
  if (
    parsed.NODE_ENV === "production" &&
    (corsOrigins.length === 0 || corsOrigins.includes("http://localhost:5173"))
  ) {
    throw new Error("Production CORS_ORIGINS must be explicitly configured");
  }

  return Object.freeze({
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    logLevel: parsed.LOG_LEVEL,
    trustProxyHops: parsed.TRUST_PROXY_HOPS,
    corsOrigins: Object.freeze(corsOrigins),
    databaseUrl: parsed.DATABASE_URL,
  });
}

export const config = parseConfig();
