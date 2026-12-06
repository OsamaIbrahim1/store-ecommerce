import { describe, it, expect, vi } from "vitest";
import { address, api, asAdmin, asUser, createProduct, createUser, orderPayload } from "./helpers.js";
import Order from "../db/models/order.model.js";
import Product from "../db/models/product.model.js";
import User from "../db/models/user.model.js";
import Review from "../db/models/review.model.js";
import { cancelAbandonedOrders } from "../src/modules/order/order.service.js";

// Capture the "e-mails" instead of sending them.
const mails = [];
vi.mock("../src/utils/mailer.js", () => ({
  sendMail: async (mail) => {
    mails.push(mail);
    return true;
  },
}));

const place = (user, payload) => api().post("/api/order/place").set(asUser(user)).send(payload);

describe("stock", () => {
  it("reserves stock when an order is placed", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: 5 });
    expect((await place(user, orderPayload(product))).status).toBe(201); // quantity 2
    expect((await Product.findById(product.id)).stock).toBe(3);
  });

  it("refuses an order for more than is left and changes nothing (even for the other lines)", async () => {
    const user = await createUser();
    const plenty = await createProduct({ name: "Plenty", stock: 10 });
    const scarce = await createProduct({ name: "Scarce", stock: 1 });
    const res = await place(user, {
      items: [{ _id: plenty.id, size: "M", quantity: 2 }, { _id: scarce.id, size: "M", quantity: 2 }],
      address,
    });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("OUT_OF_STOCK");
    expect((await Product.findById(plenty.id)).stock).toBe(10); // rolled back
    expect((await Product.findById(scarce.id)).stock).toBe(1);
    expect(await Order.countDocuments()).toBe(0);
  });

  it("sells the last unit only once when two customers order at the same time", async () => {
    const [a, b] = [await createUser(), await createUser()];
    const product = await createProduct({ stock: 1 });
    const payload = { items: [{ _id: product.id, size: "M", quantity: 1 }], address };
    const results = await Promise.all([place(a, payload), place(b, payload)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await Product.findById(product.id)).stock).toBe(0);
    expect(await Order.countDocuments()).toBe(1);
  });

  it("counts the same product in two sizes against one stock", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: 3 });
    const res = await place(user, { items: [{ _id: product.id, size: "S", quantity: 2 }, { _id: product.id, size: "M", quantity: 2 }], address });
    expect(res.status).toBe(409);
  });

  it("will not add an out-of-stock product to the cart", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: 0 });
    const res = await api().post("/api/cart/add").set(asUser(user)).send({ itemId: product.id, size: "M" });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("OUT_OF_STOCK");
  });
});

describe("cancelling orders", () => {
  it("customer cancels while 'Order Placed': stock returns once, and not after packing", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: 5 });
    await place(user, orderPayload(product));
    const order = await Order.findOne();

    expect((await api().post("/api/order/cancel").set(asUser(user)).send({ orderId: order.id })).status).toBe(200);
    expect((await Product.findById(product.id)).stock).toBe(5);
    expect((await api().post("/api/order/cancel").set(asUser(user)).send({ orderId: order.id })).status).toBe(409); // already cancelled

    await place(user, orderPayload(product));
    const second = await Order.findOne({ status: "Order Placed" });
    await api().post("/api/order/status").set(asAdmin()).send({ orderId: second.id, status: "Packing" });
    expect((await api().post("/api/order/cancel").set(asUser(user)).send({ orderId: second.id })).status).toBe(409);
  });

  it("cannot cancel someone else's order", async () => {
    const [owner, other] = [await createUser(), await createUser()];
    const product = await createProduct();
    await place(owner, orderPayload(product));
    const order = await Order.findOne();
    expect((await api().post("/api/order/cancel").set(asUser(other)).send({ orderId: order.id })).status).toBe(404);
  });

  it("admin 'Cancelled' returns stock, and a cancelled order cannot change status again", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: 5 });
    await place(user, orderPayload(product));
    const order = await Order.findOne();
    await api().post("/api/order/status").set(asAdmin()).send({ orderId: order.id, status: "Cancelled" });
    expect((await Product.findById(product.id)).stock).toBe(5);
    expect((await api().post("/api/order/status").set(asAdmin()).send({ orderId: order.id, status: "Shipping" })).status).toBe(409);
  });

  it("the cleanup job cancels old unpaid Stripe orders and frees their stock", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: 4 });
    const stripe = (date) => Order.create({
      userId: user.id, items: [{ _id: product.id, name: "x", price: 10, quantity: 1 }], amount: 20, address,
      paymentMethod: "Stripe", date,
    });
    const old = await stripe(Date.now() - 3 * 3600 * 1000);
    const fresh = await stripe(Date.now());
    expect(await cancelAbandonedOrders(60)).toBe(1);
    expect((await Order.findById(old.id)).status).toBe("Cancelled");
    expect((await Order.findById(fresh.id)).status).toBe("Order Placed");
    expect((await Product.findById(product.id)).stock).toBe(5);
  });

  it("hides unpaid Stripe checkouts from the customer and the admin list", async () => {
    const user = await createUser();
    const product = await createProduct();
    await Order.create({ userId: user.id, items: [{ _id: product.id, name: "x", price: 1, quantity: 1 }], amount: 11, address, paymentMethod: "Stripe", date: Date.now() });
    expect((await api().post("/api/order/userorders").set(asUser(user))).body.orders).toHaveLength(0);
    expect((await api().post("/api/order/list").set(asAdmin()).send({})).body.total).toBe(0);
  });
});

describe("admin order list and stats", () => {
  it("paginates and filters by status", async () => {
    const user = await createUser();
    const product = await createProduct({ stock: 50 });
    for (let i = 0; i < 5; i++) await place(user, orderPayload(product));
    const first = await Order.findOne();
    await api().post("/api/order/status").set(asAdmin()).send({ orderId: first.id, status: "Packing" });

    const page = await api().post("/api/order/list").set(asAdmin()).send({ page: 2, size: 2 });
    expect(page.body).toMatchObject({ total: 5, pages: 3, page: 2 });
    expect(page.body.orders).toHaveLength(2);
    expect((await api().post("/api/order/list").set(asAdmin()).send({ status: "Packing" })).body.total).toBe(1);
    expect((await api().post("/api/order/list").set(asAdmin()).send({ size: 1000 })).status).toBe(400);
  });

  it("returns a zero-filled daily series, revenue rules, top products and low stock", async () => {
    const user = await createUser();
    const hit = await createProduct({ name: "Hit", stock: 50, price: 10 });
    await createProduct({ name: "Nearly gone", stock: 2 });
    await place(user, orderPayload(hit)); // COD, 2 x 10 + 10 = 30
    await place(user, orderPayload(hit));
    const cancelled = await Order.findOne();
    await api().post("/api/order/status").set(asAdmin()).send({ orderId: cancelled.id, status: "Cancelled" });
    // an unpaid Stripe checkout is not revenue
    await Order.create({ userId: user.id, items: [{ _id: hit.id, name: "Hit", price: 10, quantity: 1 }], amount: 20, address, paymentMethod: "Stripe", date: Date.now() });

    const res = await api().get("/api/order/admin/stats").set(asAdmin()).query({ days: 7 });
    expect(res.status).toBe(200);
    expect(res.body.daily).toHaveLength(7);
    expect(res.body.periodRevenue).toBe(30);
    expect(res.body.periodOrders).toBe(1);
    expect(res.body.topProducts[0]).toMatchObject({ name: "Hit", units: 2 });
    expect(res.body.lowStock.map((p) => p.name)).toContain("Nearly gone");
    expect(res.body.daily.filter((d) => d.orders === 0)).toHaveLength(6);
    expect((await api().get("/api/order/admin/stats").query({ days: 7 })).status).toBe(401);
    expect((await api().get("/api/order/admin/stats").set(asAdmin()).query({ days: 1 })).status).toBe(400);
  });
});

describe("reviews", () => {
  const review = (user, productId, body = {}) =>
    api().post("/api/review").set(asUser(user)).send({ productId, rating: 5, comment: "Great", ...body });

  async function deliveredOrder(user, product) {
    await place(user, orderPayload(product));
    const order = await Order.findOne({ userId: user.id }).sort({ date: -1 });
    await Order.updateOne({ _id: order._id }, { status: "Delivered" });
  }

  it("is allowed only after a delivered order", async () => {
    const user = await createUser();
    const product = await createProduct();
    expect((await api().get("/api/review/eligibility").set(asUser(user)).query({ productId: product.id })).body.canReview).toBe(false);
    const early = await review(user, product.id);
    expect(early.status).toBe(403);
    expect(early.body.code).toBe("NOT_PURCHASED");

    await place(user, orderPayload(product)); // placed, not delivered
    expect((await review(user, product.id)).status).toBe(403);

    await Order.updateOne({}, { status: "Delivered" });
    expect((await api().get("/api/review/eligibility").set(asUser(user)).query({ productId: product.id })).body.canReview).toBe(true);
    expect((await review(user, product.id)).status).toBe(201);
  });

  it("keeps one review per customer and recomputes the product rating", async () => {
    const [a, b] = [await createUser(), await createUser()];
    const product = await createProduct({ stock: 50 });
    await deliveredOrder(a, product);
    await deliveredOrder(b, product);

    await review(a, product.id, { rating: 5 });
    await review(b, product.id, { rating: 2 });
    expect(await Review.countDocuments()).toBe(2);
    expect(await Product.findById(product.id)).toMatchObject({ rating: 3.5, reviewCount: 2 });

    await review(b, product.id, { rating: 4 }); // edit
    expect(await Review.countDocuments()).toBe(2);
    expect((await Product.findById(product.id)).rating).toBe(4.5);

    const list = await api().get("/api/review").query({ productId: product.id });
    expect(list.body.total).toBe(2);

    expect((await api().delete(`/api/review/${product.id}`).set(asUser(b))).status).toBe(200);
    expect(await Product.findById(product.id)).toMatchObject({ rating: 5, reviewCount: 1 });
    expect((await review(a, product.id, { rating: 9 })).status).toBe(400);
  });
});

describe("wishlist", () => {
  it("adds idempotently, lists, removes, and needs a login", async () => {
    const user = await createUser();
    const product = await createProduct();
    expect((await api().get("/api/wishlist")).status).toBe(401);
    await api().put(`/api/wishlist/${product.id}`).set(asUser(user));
    await api().put(`/api/wishlist/${product.id}`).set(asUser(user));
    expect((await api().get("/api/wishlist/ids").set(asUser(user))).body.ids).toEqual([product.id]);
    expect((await api().get("/api/wishlist").set(asUser(user))).body.products[0].name).toBe("Linen Shirt");
    await api().delete(`/api/wishlist/${product.id}`).set(asUser(user));
    expect((await api().get("/api/wishlist/ids").set(asUser(user))).body.ids).toEqual([]);
    expect((await api().put(`/api/wishlist/${"e".repeat(24)}`).set(asUser(user))).status).toBe(404);
  });

  it("drops products the admin deleted", async () => {
    const user = await createUser();
    const product = await createProduct();
    await api().put(`/api/wishlist/${product.id}`).set(asUser(user));
    await Product.deleteOne({ _id: product.id });
    expect((await api().get("/api/wishlist").set(asUser(user))).body.products).toEqual([]);
    expect(await User.countDocuments()).toBe(1);
  });
});

describe("login lockout", () => {
  it("locks after 3 wrong passwords (test setting), even for the right one, with Retry-After", async () => {
    const user = await createUser();
    const login = (password) => api().post("/api/user/login").send({ email: user.email, password });
    for (let i = 0; i < 3; i++) expect((await login("wrong-password")).status).toBe(401);
    const locked = await login("Passw0rd!");
    expect(locked.status).toBe(429);
    expect(locked.body.code).toBe("ACCOUNT_LOCKED");
    expect(Number(locked.headers["retry-after"])).toBeGreaterThan(0);

    await User.updateOne({ _id: user._id }, { lockUntil: new Date(Date.now() - 1000) });
    expect((await login("Passw0rd!")).status).toBe(200);
  });

  it("a successful login resets the counter and unknown e-mails look the same as wrong passwords", async () => {
    const user = await createUser();
    const login = (email, password) => api().post("/api/user/login").send({ email, password });
    await login(user.email, "nope-nope");
    await login(user.email, "nope-nope");
    expect((await login(user.email, "Passw0rd!")).status).toBe(200);
    await login(user.email, "nope-nope");
    await login(user.email, "nope-nope");
    expect((await login(user.email, "Passw0rd!")).status).toBe(200); // not locked: the counter was reset
    const ghost = await login("ghost@example.com", "whatever1");
    expect(ghost.status).toBe(401);
  });
});

describe("admin customer list", () => {
  it("lists customers with order counts, searchable and admin only", async () => {
    const buyer = await createUser({ name: "Mona Buyer" });
    await createUser({ name: "Other Person" });
    const product = await createProduct();
    await place(buyer, orderPayload(product));
    expect((await api().get("/api/user/admin/list")).status).toBe(401);
    const all = await api().get("/api/user/admin/list").set(asAdmin());
    expect(all.body.total).toBe(2);
    const found = await api().get("/api/user/admin/list").set(asAdmin()).query({ search: "mona" });
    expect(found.body.users).toHaveLength(1);
    expect(found.body.users[0]).toMatchObject({ name: "Mona Buyer", orders: 1 });
    expect(found.body.users[0].password).toBeUndefined();
  });
});

describe("password reset", () => {
  it("answers the same for unknown e-mails, and the token works exactly once", async () => {
    mails.length = 0;
    const user = await createUser();

    const unknown = await api().post("/api/user/forgot-password").send({ email: "nobody@example.com" });
    const known = await api().post("/api/user/forgot-password").send({ email: user.email });
    expect(unknown.status).toBe(200);
    expect(known.body).toEqual(unknown.body);
    expect(mails).toHaveLength(1); // only the real account got an e-mail

    const token = mails.at(-1).text.match(/token=([a-f0-9]{64})/)[1];
    const stored = await User.findById(user._id).select("+resetTokenHash");
    expect(stored.resetTokenHash).not.toBe(token); // only the hash is stored

    expect((await api().post("/api/user/reset-password").send({ token, password: "short" })).status).toBe(400);
    expect((await api().post("/api/user/reset-password").send({ token, password: "BrandNew-pass1" })).status).toBe(200);
    expect((await api().post("/api/user/reset-password").send({ token, password: "Another-pass22" })).status).toBe(400); // used

    const login = (password) => api().post("/api/user/login").send({ email: user.email, password });
    expect((await login("Passw0rd!")).status).toBe(401);
    expect((await login("BrandNew-pass1")).status).toBe(200);
  });

  it("rejects an expired or made-up token and unlocks a locked account", async () => {
    const user = await createUser();
    await User.updateOne({ _id: user._id }, { lockUntil: new Date(Date.now() + 3600 * 1000) });
    const fake = "a".repeat(64);
    expect((await api().post("/api/user/reset-password").send({ token: fake, password: "BrandNew-pass1" })).status).toBe(400);

    const crypto = await import("node:crypto");
    const token = "b".repeat(64);
    await User.updateOne({ _id: user._id }, {
      resetTokenHash: crypto.createHash("sha256").update(token).digest("hex"),
      resetTokenExpires: new Date(Date.now() - 1000),
    });
    expect((await api().post("/api/user/reset-password").send({ token, password: "BrandNew-pass1" })).status).toBe(400); // expired

    await User.updateOne({ _id: user._id }, { resetTokenExpires: new Date(Date.now() + 60000) });
    expect((await api().post("/api/user/reset-password").send({ token, password: "BrandNew-pass1" })).status).toBe(200);
    expect((await api().post("/api/user/login").send({ email: user.email, password: "BrandNew-pass1" })).status).toBe(200); // lock cleared
  });
});
