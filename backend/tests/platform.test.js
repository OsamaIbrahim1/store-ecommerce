import { describe, it, expect } from "vitest";
import { api } from "./helpers.js";
import { openApiSpec } from "../src/docs/openapi.js";
import { assertEnv } from "../src/config/env.js";

describe("platform", () => {
  it("answers the health check and unknown routes with JSON", async () => {
    expect((await api().get("/health")).body.status).toBe("ok");
    const missing = await api().get("/nope");
    expect(missing.status).toBe(404);
    expect(missing.body.success).toBe(false);
  });

  it("serves the OpenAPI spec and Swagger UI, with every operation tagged and summarised", async () => {
    const json = await api().get("/docs.json");
    expect(Object.keys(json.body.paths).length).toBeGreaterThanOrEqual(14);

    for (const [path, methods] of Object.entries(openApiSpec.paths)) {
      for (const [method, op] of Object.entries(methods)) {
        expect(op.tags?.length, `${method} ${path}`).toBeGreaterThan(0);
        expect(op.summary, `${method} ${path}`).toBeTruthy();
      }
    }
    const ui = await api().get("/docs/");
    expect(ui.status).toBe(200);
    expect(ui.text.toLowerCase()).toContain("swagger");
  });

  it("sends security headers and rejects malformed JSON with 400", async () => {
    expect((await api().get("/health")).headers["x-content-type-options"]).toBe("nosniff");
    const bad = await api().post("/api/user/login").set("Content-Type", "application/json").send("{not json");
    expect(bad.status).toBe(400);
  });

  it("refuses to boot without required secrets or with a weak JWT secret", () => {
    expect(() => assertEnv({})).toThrow(/CONNECTION_URL_HOST/);
    expect(() =>
      assertEnv({ CONNECTION_URL_HOST: "x", JWT_SECRET: "short", ADMIN_EMAIL: "a", ADMIN_PASSWORD: "b" })
    ).toThrow(/JWT_SECRET/);
  });
});
