import { Router } from "express";
import type { PrismaClient } from "../../generated/prisma/client.js";

export type DatabaseProbe = () => Promise<PrismaClient>;

export function createHealthRouter(databaseProbe: DatabaseProbe): Router {
  const router = Router();
  router.get("/live", (_request, response) => {
    response.status(200).json({ data: { status: "ok" } });
  });
  router.get("/ready", async (_request, response) => {
    try {
      const prisma = await databaseProbe();
      await prisma.$queryRaw`SELECT 1`;
      response.status(200).json({ data: { status: "ready" } });
    } catch {
      response.status(503).json({
        error: {
          code: "DEPENDENCY_UNAVAILABLE",
          message: "Service is not ready",
          requestId: String(response.locals.requestId ?? "unknown"),
        },
      });
    }
  });
  return router;
}
