import { PrismaClient } from "@prisma/client";
import { getEnv } from "./env.js";
import { logger } from "./logger.js";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export function createPrismaClient(): PrismaClient {
  const env = getEnv();
  return new PrismaClient({
    datasources: {
      db: {
        url: env.DATABASE_URL,
      },
    },
    log:
      env.NODE_ENV === "development"
        ? [
            { emit: "event", level: "error" },
            { emit: "event", level: "warn" },
          ]
        : [{ emit: "event", level: "error" }],
  });
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  latencyMs: number;
  error?: string;
}> {
  const startedAt = performance.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      connected: true,
      latencyMs: Math.round((performance.now() - startedAt) * 100) / 100,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database health check failed";
    logger.warn({ err }, "Database health check failed");
    return {
      connected: false,
      latencyMs: Math.round((performance.now() - startedAt) * 100) / 100,
      error: message,
    };
  }
}
