import Order from "../../../db/models/order.model.js";
import Product from "../../../db/models/product.model.js";
import User from "../../../db/models/user.model.js";
import { currency, deliveryFee, frontendUrl } from "../../config/env.js";
import { constructWebhookEvent, getStripe } from "../../payment/stripe.js";
import { httpError } from "../../utils/async-handler.js";
import { statsTimezone, lowStockThreshold } from "../../config/env.js";
import { cancelOrder, releaseStock, reserveStock } from "./order.service.js";

//============================ helpers ============================//

// Builds the order lines from the DATABASE. Prices, names and images are never taken from the client,
// otherwise anyone could buy a jacket for 1 cent by editing the request.
async function buildOrder(rawItems) {
  const ids = [...new Set(rawItems.map((item) => item._id))];
  const products = await Product.find({ _id: { $in: ids } });
  const byId = new Map(products.map((product) => [product.id, product]));

  let subtotal = 0;
  const items = rawItems.map(({ _id, size, quantity }) => {
    const product = byId.get(_id);
    if (!product) throw httpError(400, "A product in your cart no longer exists");
    if (!product.sizes.includes(size)) {
      throw httpError(400, `Size ${size} is not available for ${product.name}`);
    }
    subtotal += product.price * quantity;
    return {
      _id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      category: product.category,
      size,
      quantity,
    };
  });

  return { items, amount: Math.round((subtotal + deliveryFee()) * 100) / 100 };
}

const clearCart = (userId) => User.updateOne({ _id: userId }, { cartData: {} });

// Only an unpaid order can become paid, so the webhook, the verify call and any replay
// can all run for the same order and exactly one of them has an effect.
async function markPaid(orderId) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, payment: false },
    { payment: true },
    { new: true }
  );
  if (order) await clearCart(order.userId);
  return order;
}

//====================== cash on delivery ======================//
export const placeOrder = async (req, res) => {
  const { items, amount } = await buildOrder(req.body.items);

  await reserveStock(items);
  try {
    await Order.create({
      userId: req.userId,
      items,
      amount,
      address: req.body.address,
      paymentMethod: "COD",
      date: Date.now(),
    });
  } catch (err) {
    await releaseStock(items);
    throw err;
  }
  await clearCart(req.userId);

  res.status(201).json({ success: true, message: "Order Placed" });
};

//====================== Stripe Checkout ======================//
export const placeOrderStripe = async (req, res) => {
  const stripe = getStripe(); // 503 before we create anything if Stripe is not configured
  const { items, amount } = await buildOrder(req.body.items);

  await reserveStock(items);
  let order;
  try {
    order = await Order.create({
      userId: req.userId,
      items,
      amount,
      address: req.body.address,
      paymentMethod: "Stripe",
      date: Date.now(),
    });
  } catch (err) {
    await releaseStock(items);
    throw err;
  }

  const line_items = items.map((item) => ({
    price_data: {
      currency: currency(),
      product_data: { name: `${item.name} (${item.size})` },
      unit_amount: Math.round(item.price * 100),
    },
    quantity: item.quantity,
  }));
  if (deliveryFee() > 0) {
    line_items.push({
      price_data: {
        currency: currency(),
        product_data: { name: "Delivery Charges" },
        unit_amount: Math.round(deliveryFee() * 100),
      },
      quantity: 1,
    });
  }

  try {
    const base = frontendUrl();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items,
      metadata: { orderId: order.id },
      success_url: `${base}/verify?success=true&orderId=${order.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/verify?success=false&orderId=${order.id}`,
    });
    await Order.updateOne({ _id: order._id }, { stripeSessionId: session.id });

    res.status(201).json({ success: true, message: "Order Placed", session_url: session.url });
  } catch (err) {
    await Order.findOneAndDelete({ _id: order._id }); // no orphan order if Stripe refused
    await releaseStock(items);
    throw err;
  }
};

//====================== confirm payment after the redirect ======================//
// The browser's "success=true" proves nothing, so we ask Stripe whether the session is really paid.
export const verifyStripe = async (req, res) => {
  const { orderId, success, sessionId } = req.body;

  const order = await Order.findOne({ _id: orderId, userId: req.userId, paymentMethod: "Stripe" });
  if (!order) throw httpError(404, "Order not found");

  if (order.payment) {
    return res.json({ success: true, message: "Payment Success" });
  }

  if (success !== "true") {
    await cancelOrder({ _id: order._id, payment: false }); // customer abandoned checkout: give the stock back
    return res.json({ success: false, message: "Payment cancelled" });
  }

  if (!sessionId || sessionId !== order.stripeSessionId) {
    throw httpError(400, "Invalid payment session");
  }
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid" || session.metadata?.orderId !== order.id) {
    throw httpError(402, "Payment not completed");
  }

  await markPaid(order._id);
  res.json({ success: true, message: "Payment Success" });
};

//====================== Stripe webhook (server to server) ======================//
// Mounted with express.raw() in app.js: the signature covers the exact bytes Stripe sent.
export const stripeWebhook = async (req, res) => {
  let event;
  try {
    event = constructWebhookEvent(req.body, req.headers["stripe-signature"]);
  } catch (err) {
    if (err.status === 503) throw err;
    throw httpError(400, "Webhook signature verification failed");
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    if (session.payment_status === "paid" && session.metadata?.orderId) {
      await markPaid(session.metadata.orderId);
    }
  }
  res.json({ received: true });
};

//====================== customer ======================//
export const userOrders = async (req, res) => {
  // Unpaid Stripe orders are checkouts in progress, not orders yet.
  const orders = await Order.find({ userId: req.userId, $nor: [{ paymentMethod: "Stripe", payment: false }] }).sort({ date: -1 });
  res.json({ success: true, orders });
};

// A customer can cancel only while the order has not been packed.
export const cancelMyOrder = async (req, res) => {
  const order = await Order.findOne({ _id: req.body.orderId, userId: req.userId });
  if (!order) throw httpError(404, "Order not found");
  if (order.status !== "Order Placed") throw httpError(409, "This order can no longer be cancelled");
  const cancelled = await cancelOrder({ _id: order._id, status: "Order Placed" });
  if (!cancelled) throw httpError(409, "This order can no longer be cancelled");
  res.json({ success: true, message: "Order cancelled" });
};

//====================== admin ======================//
// Paginated: { page, size, status } -> { orders, total, page, pages }
export const allOrders = async (req, res) => {
  const { page, size, status } = req.body;
  const filter = { $nor: [{ paymentMethod: "Stripe", payment: false }], ...(status && { status }) };
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ date: -1 }).skip((page - 1) * size).limit(size),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, orders, total, page, pages: Math.max(1, Math.ceil(total / size)) });
};

export const updateOrderStatus = async (req, res) => {
  const { orderId, status } = req.body;
  if (status === "Cancelled") {
    const cancelled = await cancelOrder({ _id: orderId });
    if (!cancelled) {
      if (!(await Order.exists({ _id: orderId }))) throw httpError(404, "Order not found");
    }
    return res.json({ success: true, message: "Order Status Updated" });
  }
  const order = await Order.findOneAndUpdate({ _id: orderId, status: { $ne: "Cancelled" } }, { status }, { new: true });
  if (!order) {
    if (!(await Order.exists({ _id: orderId }))) throw httpError(404, "Order not found");
    throw httpError(409, "A cancelled order cannot change status");
  }
  res.json({ success: true, message: "Order Status Updated" });
};

// Dashboard numbers. Revenue counts orders that are not cancelled and are paid (Stripe) or cash on delivery.
export const adminStats = async (req, res) => {
  const days = req.query.days;
  const tz = statsTimezone();
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  const counted = { date: { $gte: since }, status: { $ne: "Cancelled" }, $or: [{ payment: true }, { paymentMethod: "COD" }] };

  const [daily, top, byStatus, lowStock, totals] = await Promise.all([
    Order.aggregate([
      { $match: counted },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: { $toDate: "$date" }, timezone: tz } }, orders: { $sum: 1 }, revenue: { $sum: "$amount" } } },
    ]),
    Order.aggregate([
      { $match: counted },
      { $unwind: "$items" },
      { $group: { _id: "$items._id", name: { $first: "$items.name" }, units: { $sum: "$items.quantity" }, revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } } } },
      { $sort: { units: -1 } },
      { $limit: 5 },
    ]),
    Order.aggregate([{ $match: { date: { $gte: since }, $nor: [{ paymentMethod: "Stripe", payment: false }] } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Product.find({ stock: { $lte: lowStockThreshold() } }, "name stock image").sort({ stock: 1 }).limit(10).lean(),
    Promise.all([Product.countDocuments(), User.countDocuments()]),
  ]);

  // Zero-filled series: a day without sales is a point on the chart, not a gap.
  const byDay = new Map(daily.map((d) => [d._id, d]));
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const key = fmt.format(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
    const row = byDay.get(key);
    series.push({ date: key, orders: row?.orders || 0, revenue: Math.round((row?.revenue || 0) * 100) / 100 });
  }

  res.json({
    success: true,
    days,
    periodRevenue: Math.round(series.reduce((sum, d) => sum + d.revenue, 0) * 100) / 100,
    periodOrders: series.reduce((sum, d) => sum + d.orders, 0),
    products: totals[0],
    customers: totals[1],
    daily: series,
    topProducts: top.map(({ _id, ...rest }) => ({ productId: _id, ...rest })),
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    lowStock,
    lowStockThreshold: lowStockThreshold(),
  });
};
