import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import type { PrismaClient } from "../src/generated/prisma/client.js";
import { createHealthRouter } from "../src/modules/health/health.routes.js";

describe("health foundation", () => {
  it("reports liveness without probing dependencies", async () => {
    const probe = vi.fn();
    const express = await import("express");
    const app = express.default();
    app.use((_req, res, next) => {
      res.locals.requestId = "test-request";
      next();
    });
    app.use("/health", createHealthRouter(probe));
    const response = await request(app).get("/health/live");
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("ok");
    expect(probe).not.toHaveBeenCalled();
  });

  it("reports readiness as unavailable when the database probe fails", async () => {
    const express = await import("express");
    const app = express.default();
    app.use((_req, res, next) => {
      res.locals.requestId = "test-request";
      next();
    });
    app.use(
      "/health",
      createHealthRouter(async () => {
        throw new Error("private database detail");
      }),
    );
    const response = await request(app).get("/health/ready");
    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe("DEPENDENCY_UNAVAILABLE");
    expect(JSON.stringify(response.body)).not.toContain(
      "private database detail",
    );
  });

  it("reports readiness after a successful database probe", async () => {
    const prisma = {
      $queryRaw: vi.fn().mockResolvedValue([{ 1: 1 }]),
    } as unknown as PrismaClient;
    const express = await import("express");
    const app = express.default();
    app.use(
      "/health",
      createHealthRouter(async () => prisma),
    );
    const response = await request(app).get("/health/ready");
    expect(response.status).toBe(200);
    expect(prisma.$queryRaw).toHaveBeenCalledOnce();
  });
});
