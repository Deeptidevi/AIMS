import { createApp } from "./app.js";
import { getEnv } from "./config/env.js";
import { logger } from "./config/logger.js";
import { checkDatabaseHealth, prisma } from "./config/prisma.js";

async function startServer() {
  const env = getEnv();
  const app = createApp();

  const dbHealth = await checkDatabaseHealth();
  if (!dbHealth.connected) {
    logger.warn(
      { error: dbHealth.error },
      "Initial database check failed; server starting in degraded state until Neon DB is reachable",
    );
  } else {
    logger.info({ latencyMs: dbHealth.latencyMs }, "PostgreSQL database connection verified");
  }

  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "AIM Sales Journey backend listening");
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutting down backend server");
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

startServer().catch((err) => {
  logger.error({ err }, "Fatal error starting backend server");
  process.exit(1);
});
