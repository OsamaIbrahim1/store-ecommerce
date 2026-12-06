import { describe, it, expect } from "vitest";
import { api } from "./helpers.js";
import { resetMetrics } from "../src/utils/metrics.js";
import { redact } from "../src/utils/logger.js";

describe("operations", () => {
  it("readiness reports the database state", async () => {
    const res = await api().get("/health/ready");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ready", db: "up" });
  });

  it("adds an x-request-id and honours the one the caller sends", async () => {
    expect((await api().get("/health")).headers["x-request-id"]).toBeTruthy();
    expect((await api().get("/health").set("x-request-id", "abc-123")).headers["x-request-id"]).toBe("abc-123");
  });

  it("exposes Prometheus metrics with route patterns, not raw URLs", async () => {
    resetMetrics();
    await api().get("/api/product/single").query({ productId: "a".repeat(24) });
    await api().get("/api/product/single").query({ productId: "b".repeat(24) });
    const res = await api().get("/metrics");
    expect(res.status).toBe(200);
    expect(res.text).toContain('route="/api/product/single"');
    expect(res.text).not.toContain("a".repeat(24));
  });

  it("protects /metrics with a bearer token when one is configured", async () => {
    process.env.METRICS_TOKEN = "scrape-me";
    try {
      expect((await api().get("/metrics")).status).toBe(401);
      expect((await api().get("/metrics").set("Authorization", "Bearer scrape-me")).status).toBe(200);
    } finally {
      process.env.METRICS_TOKEN = "";
    }
  });

  it("redacts secrets before they reach the logs", () => {
    const out = redact({ email: "a@b.c", password: "hunter2", nested: { token: "jwt", ok: 1 } });
    expect(JSON.stringify(out)).not.toContain("hunter2");
    expect(JSON.stringify(out)).not.toContain('"jwt"');
    expect(out.nested.ok).toBe(1);
  });
});
