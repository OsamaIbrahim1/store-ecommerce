import { describe, it, expect } from "vitest";
import jwt from "jsonwebtoken";
import { api, asAdmin, asUser, createProduct, createUser } from "./helpers.js";
import User from "../db/models/user.model.js";

const creds = { name: "Osama", email: "Osama@Example.com", password: "Passw0rd!" };

describe("users", () => {
  it("registers, stores a bcrypt hash and normalises the e-mail", async () => {
    const res = await api().post("/api/user/register").send(creds);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();

    const user = await User.findOne({ email: "osama@example.com" });
    expect(user.password).not.toBe(creds.password);
    expect(user.password.startsWith("$2")).toBe(true);
  });

  it("rejects weak passwords, bad e-mails and duplicates", async () => {
    expect((await api().post("/api/user/register").send({ ...creds, password: "short" })).status).toBe(400);
    expect((await api().post("/api/user/register").send({ ...creds, email: "nope" })).status).toBe(400);

    await api().post("/api/user/register").send(creds);
    expect((await api().post("/api/user/register").send(creds)).status).toBe(409);
  });

  it("logs in and answers identically for a wrong password and an unknown e-mail", async () => {
    await api().post("/api/user/register").send(creds);

    const ok = await api().post("/api/user/login").send({ email: creds.email, password: creds.password });
    expect(ok.status).toBe(200);

    const wrongPass = await api().post("/api/user/login").send({ email: creds.email, password: "wrong-pass-1" });
    const unknown = await api().post("/api/user/login").send({ email: "who@example.com", password: "wrong-pass-1" });
    expect(wrongPass.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrongPass.body.message).toBe(unknown.body.message);
  });

  it("issues expiring tokens that carry no secrets", async () => {
    const { body } = await api().post("/api/user/register").send(creds);
    const payload = jwt.decode(body.token);
    expect(payload.role).toBe("user");
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });
});

describe("admin login and authorization", () => {
  it("logs the admin in with the configured credentials only", async () => {
    const ok = await api().post("/api/user/admin").send({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    expect(ok.status).toBe(200);
    // The old version signed `email + password` into the token. It must never contain the password.
    expect(Buffer.from(ok.body.token.split(".")[1], "base64url").toString()).not.toContain(process.env.ADMIN_PASSWORD);

    const bad = await api().post("/api/user/admin").send({ email: process.env.ADMIN_EMAIL, password: "nope" });
    expect(bad.status).toBe(401);
  });

  it("keeps ordinary customers out of every admin endpoint (and does not run the handler)", async () => {
    const user = await createUser();
    const product = await createProduct();

    const remove = await api().post("/api/product/remove").set(asUser(user)).send({ id: product.id });
    expect(remove.status).toBe(401);
    expect(await (await import("../db/models/product.model.js")).default.countDocuments()).toBe(1);

    expect((await api().post("/api/order/list").set(asUser(user))).status).toBe(401);
    expect((await api().post("/api/order/status").set(asUser(user)).send({})).status).toBe(401);
    expect((await api().post("/api/product/add-product").set(asUser(user))).status).toBe(401);
  });

  it("rejects missing, garbage, expired and wrongly signed tokens", async () => {
    expect((await api().post("/api/order/list")).status).toBe(401);
    expect((await api().post("/api/order/list").set({ token: "garbage" })).status).toBe(401);

    const expired = jwt.sign({ role: "admin" }, process.env.JWT_SECRET, { expiresIn: -10 });
    expect((await api().post("/api/order/list").set({ token: expired })).status).toBe(401);

    const forged = jwt.sign({ role: "admin" }, "another-secret-entirely");
    expect((await api().post("/api/order/list").set({ token: forged })).status).toBe(401);

    expect((await api().post("/api/order/list").set(asAdmin())).status).toBe(200);
  });

  it("does not let an admin token act as a customer", async () => {
    expect((await api().post("/api/cart/get").set(asAdmin())).status).toBe(401);
  });
});
