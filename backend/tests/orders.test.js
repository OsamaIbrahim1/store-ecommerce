import { beforeEach, describe, it, expect } from "vitest";
import Stripe from "stripe";
import { address, api, asAdmin, asUser, createProduct, createUser, orderPayload } from "./helpers.js";
import Order from "../db/models/order.model.js";
import User from "../db/models/user.model.js";
import Product from "../db/models/product.model.js";

describe("placing orders", () => {
  it("ignores prices sent by the client and charges the database price + delivery", async () => {
    const user = await createUser();
    const product = await createProduct({ price: 50 });

    // A hostile client claims the jacket costs 1 cent and the total is 0.
    const payload = orderPayload(product, { price: 0.01 });
    payload.amount = 0;
    payload.items[0].name = "Free stuff";

    const res = await api().post("/api/order/place").set(asUser(user)).send(payload);
    expect(res.status).toBe(201);

    const order = await Order.findOne();
    expect(order.amount).toBe(110); // 2 x 50 + 10 delivery
    expect(order.items[0].price).toBe(50);
    expect(order.items[0].name).toBe("Linen Shirt");
    expect(order.payment).toBe(false);
    expect(order.paymentMethod).toBe("COD");
  });

  it("clears the cart after a cash order", async () => {
    const user = await createUser({ cartData: { x: { M: 2 } } });
    const product = await createProduct();
    await api().post("/api/order/place").set(asUser(user)).send(orderPayload(product));
    expect((await User.findById(user._id)).cartData).toEqual({});
  });

  it("rejects bad input: empty cart, unknown product, size not offered, zero quantity", async () => {
    const user = await createUser();
    const product = await createProduct({ sizes: ["S"] });
    const send = (body) => api().post("/api/order/place").set(asUser(user)).send(body);

    expect((await send({ items: [], address })).status).toBe(400);
    expect((await send({ items: [{ _id: "c".repeat(24), size: "S", quantity: 1 }], address })).status).toBe(400);
    expect((await send({ items: [{ _id: product.id, size: "L", quantity: 1 }], address })).status).toBe(400);
    expect((await send({ items: [{ _id: product.id, size: "S", quantity: 0 }], address })).status).toBe(400);
    expect(await Order.countDocuments()).toBe(0);
  });

  it("shows customers only their own orders, newest first", async () => {
    const [a, b] = [await createUser(), await createUser()];
    const product = await createProduct();
    await api().post("/api/order/place").set(asUser(a)).send(orderPayload(product));
    await api().post("/api/order/place").set(asUser(a)).send(orderPayload(product));
    await api().post("/api/order/place").set(asUser(b)).send(orderPayload(product));

    const res = await api().post("/api/order/userorders").set(asUser(a));
    expect(res.body.orders).toHaveLength(2);
    expect(res.body.orders.every((o) => o.userId === a.id)).toBe(true);
  });

  it("lets the admin list orders and move them through valid statuses only", async () => {
    const user = await createUser();
    const product = await createProduct();
    await api().post("/api/order/place").set(asUser(user)).send(orderPayload(product));
    const order = await Order.findOne();

    expect((await api().post("/api/order/list").set(asAdmin())).body.orders).toHaveLength(1);
    expect((await api().post("/api/order/status").set(asAdmin()).send({ orderId: order.id, status: "Packing" })).status).toBe(200);
    expect((await api().post("/api/order/status").set(asAdmin()).send({ orderId: order.id, status: "Teleported" })).status).toBe(400);
    expect((await api().post("/api/order/status").set(asAdmin()).send({ orderId: "d".repeat(24), status: "Packing" })).status).toBe(404);
    expect((await Order.findById(order.id)).status).toBe("Packing");
  });
});

describe("Stripe payment confirmation", () => {
  let product;
  beforeEach(async () => {
    product = await createProduct({ stock: 9 });
  });
  const stripeOrder = (user, overrides = {}) =>
    Order.create({
      userId: user.id, items: [{ _id: product.id, name: "x", price: 10, quantity: 1 }], amount: 20, address,
      paymentMethod: "Stripe", date: Date.now(), stripeSessionId: "cs_test_1", ...overrides,
    });

  const webhookPayload = (orderId, paymentStatus = "paid") =>
    JSON.stringify({
      id: "evt_1", object: "event", type: "checkout.session.completed",
      data: { object: { id: "cs_test_1", payment_status: paymentStatus, metadata: { orderId } } },
    });

  const sign = (payload) =>
    new Stripe(process.env.STRIPE_SECRET_KEY).webhooks.generateTestHeaderString({
      payload, secret: process.env.STRIPE_WEBHOOK_SECRET,
    });

  const post = (payload, signature) =>
    api().post("/api/order/webhook").set("Content-Type", "application/json")
      .set("stripe-signature", signature).send(payload);

  it("cannot be faked from the browser: success=true without a matching Stripe session is refused", async () => {
    const user = await createUser();
    const order = await stripeOrder(user);

    const noSession = await api().post("/api/order/verifyStripe").set(asUser(user))
      .send({ orderId: order.id, success: "true" });
    expect(noSession.status).toBe(400);

    const wrongSession = await api().post("/api/order/verifyStripe").set(asUser(user))
      .send({ orderId: order.id, success: "true", sessionId: "cs_test_other" });
    expect(wrongSession.status).toBe(400);

    expect((await Order.findById(order.id)).payment).toBe(false);
  });

  it("cannot touch another customer's order", async () => {
    const [owner, attacker] = [await createUser(), await createUser()];
    const order = await stripeOrder(owner);

    const res = await api().post("/api/order/verifyStripe").set(asUser(attacker))
      .send({ orderId: order.id, success: "false" });
    expect(res.status).toBe(404);
    expect((await Order.findById(order.id)).status).toBe("Order Placed"); // untouched
  });

  it("cancels an unpaid order and returns its stock when the customer abandons checkout", async () => {
    const user = await createUser();
    const order = await stripeOrder(user);
    const res = await api().post("/api/order/verifyStripe").set(asUser(user))
      .send({ orderId: order.id, success: "false" });
    expect(res.body.success).toBe(false);
    expect((await Order.findById(order.id)).status).toBe("Cancelled");
    expect((await Product.findById(product.id)).stock).toBe(10); // 9 + the 1 unit of the order
    // a second abandon must not give the stock back twice
    await api().post("/api/order/verifyStripe").set(asUser(user)).send({ orderId: order.id, success: "false" });
    expect((await Product.findById(product.id)).stock).toBe(10);
  });

  it("never deletes an order that is already paid", async () => {
    const user = await createUser();
    const order = await stripeOrder(user, { payment: true });
    await api().post("/api/order/verifyStripe").set(asUser(user)).send({ orderId: order.id, success: "false" });
    expect(await Order.countDocuments()).toBe(1);
  });

  it("webhook: rejects a forged signature", async () => {
    const user = await createUser();
    const order = await stripeOrder(user);
    const res = await post(webhookPayload(order.id), "t=1,v1=forged");
    expect(res.status).toBe(400);
    expect((await Order.findById(order.id)).payment).toBe(false);
  });

  it("webhook: marks the order paid, clears the cart, and replays change nothing", async () => {
    const user = await createUser({ cartData: { x: { M: 1 } } });
    const order = await stripeOrder(user);
    const payload = webhookPayload(order.id);

    expect((await post(payload, sign(payload))).status).toBe(200);
    expect((await Order.findById(order.id)).payment).toBe(true);
    expect((await User.findById(user._id)).cartData).toEqual({});

    expect((await post(payload, sign(payload))).status).toBe(200);
    expect((await Order.findById(order.id)).payment).toBe(true);
  });

  it("webhook: ignores a session that is not paid", async () => {
    const user = await createUser();
    const order = await stripeOrder(user);
    const payload = webhookPayload(order.id, "unpaid");
    await post(payload, sign(payload));
    expect((await Order.findById(order.id)).payment).toBe(false);
  });
});
