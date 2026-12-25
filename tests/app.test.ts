import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("HTTP foundation", () => {
  it("returns a request identifier and a liveness response", async () => {
    const response = await request(createApp()).get("/api/v1/health/live");
    expect(response.status).toBe(200);
    expect(response.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/i);
    expect(response.body).toEqual({ data: { status: "ok" } });
  });

  it("returns a safe structured error for malformed JSON", async () => {
    const response = await request(createApp())
      .post("/api/v1/foundation-test")
      .set("Content-Type", "application/json")
      .send("{");
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_JSON");
    expect(response.body.error.requestId).toBe(
      response.headers["x-request-id"],
    );
  });

  it("returns a structured not-found response", async () => {
    const response = await request(createApp()).get("/api/v1/unknown");
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});
