import type { RequestHandler } from "express";

export const requestContext: RequestHandler = (request, response, next) => {
  const requestId = String(
    (request as typeof request & { id?: string }).id ?? "unknown",
  );
  response.locals.requestId = requestId;
  response.setHeader("X-Request-Id", requestId);
  next();
};
