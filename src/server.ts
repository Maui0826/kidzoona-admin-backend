import { createApp } from "./app.js";
import { config } from "./config/env.js";
import { disconnectDatabase } from "./infrastructure/database/prisma.js";
import { logger } from "./infrastructure/logging/logger.js";

const server = createApp().listen(config.port, () => {
  logger.info({ port: config.port }, "API server listening");
});

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "Graceful shutdown started");
  server.close(async (error) => {
    if (error) logger.error({ err: error }, "HTTP server close failed");
    try {
      await disconnectDatabase();
      process.exitCode = error ? 1 : 0;
    } catch (disconnectError) {
      logger.error({ err: disconnectError }, "Database disconnect failed");
      process.exitCode = 1;
    }
  });
  setTimeout(() => {
    logger.error("Graceful shutdown timed out");
    process.exit(1);
  }, 10_000).unref();
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
