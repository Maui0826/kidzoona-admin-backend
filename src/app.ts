import { randomUUID } from "node:crypto";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { pinoHttp } from "pino-http";
import { config } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { requestContext } from "./middleware/request-context.js";
import { logger } from "./infrastructure/logging/logger.js";
import { getPrismaClient } from "./infrastructure/database/prisma.js";
import { createHealthRouter } from "./modules/health/health.routes.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxyHops);
  app.use(helmet());
  app.use(
    cors({
      origin: [...config.corsOrigins],
      methods: ["GET", "HEAD", "OPTIONS"],
      maxAge: 600,
    }),
  );
  app.use(
    pinoHttp({
      logger,
      genReqId: () => randomUUID(),
      autoLogging: config.nodeEnv !== "test" && {
        ignore: (request) => request.url === "/api/v1/health/live",
      },
      customErrorObject: (request, response, error) => ({
        request: { id: request.id, method: request.method, path: request.url },
        response: { statusCode: response.statusCode },
        errorName: error.name,
      }),
      customErrorMessage: () => "HTTP request failed",
    }),
  );
  app.use(requestContext);
  app.use(express.json({ limit: "64kb", strict: true }));
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 120,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler: (_request, response) =>
        response.status(429).json({
          error: {
            code: "RATE_LIMITED",
            message: "Too many requests",
            requestId: String(response.locals.requestId ?? "unknown"),
          },
        }),
    }),
  );
  app.use(
    "/api/v1/health",
    createHealthRouter(async () => getPrismaClient()),
  );
  app.use((_request, response) => {
    response.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Resource not found",
        requestId: String(response.locals.requestId ?? "unknown"),
      },
    });
  });
  app.use(errorHandler);
  return app;
}
