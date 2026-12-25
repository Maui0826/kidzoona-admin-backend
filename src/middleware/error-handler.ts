import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/app-error.js";
import { logger } from "../infrastructure/logging/logger.js";

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  request,
  response,
  _next,
) => {
  const requestId = String(response.locals.requestId ?? "unknown");
  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        requestId,
        details: error.issues.map(({ path, message }) => ({ path, message })),
      },
    });
    return;
  }
  if (error instanceof AppError) {
    response
      .status(error.statusCode)
      .json({ error: { code: error.code, message: error.message, requestId } });
    return;
  }
  if (typeof error === "object" && error !== null && "type" in error) {
    const type = String(error.type);
    if (type === "entity.too.large") {
      response.status(413).json({
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "Request body is too large",
          requestId,
        },
      });
      return;
    }
    if (type === "entity.parse.failed") {
      response.status(400).json({
        error: {
          code: "INVALID_JSON",
          message: "Request body must be valid JSON",
          requestId,
        },
      });
      return;
    }
  }
  const errorName = error instanceof Error ? error.name : "UnknownError";
  logger.error(
    { errorName, requestId, method: request.method, path: request.path },
    "Unhandled request error",
  );
  response.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
      requestId,
    },
  });
};
