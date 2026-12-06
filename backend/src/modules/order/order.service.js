import Order from "../../../db/models/order.model.js";
import Product from "../../../db/models/product.model.js";
import { httpError } from "../../utils/async-handler.js";
import { cache } from "../../utils/cache.js";

// Total units per product (the same product in two sizes shares one stock counter).
export function quantitiesByProduct(items) {
  const totals = new Map();
  for (const item of items) totals.set(String(item._id), (totals.get(String(item._id)) || 0) + item.quantity);
  return totals;
}

// Takes the units out of stock. Each decrement is a single atomic update guarded by stock >= qty,
// so two customers can never buy the last unit. If one product is short, the ones already taken are put back.
export async function reserveStock(items) {
  const taken = [];
  for (const [id, qty] of quantitiesByProduct(items)) {
    const result = await Product.updateOne({ _id: id, stock: { $gte: qty } }, { $inc: { stock: -qty } });
    if (result.modifiedCount !== 1) {
      await releaseStock(taken.map(([takenId, takenQty]) => ({ _id: takenId, quantity: takenQty })));
      const product = await Product.findById(id, "name stock");
      throw Object.assign(
        httpError(409, product ? `Only ${product.stock} left of ${product.name}` : "A product in your cart no longer exists"),
        { code: "OUT_OF_STOCK" }
      );
    }
    taken.push([id, qty]);
  }
  await cache.invalidate("catalog:");
}

export async function releaseStock(items) {
  for (const [id, qty] of quantitiesByProduct(items)) {
    await Product.updateOne({ _id: id }, { $inc: { stock: qty } });
  }
  await cache.invalidate("catalog:");
}

// Only one caller can move an order to Cancelled, so stock is returned exactly once.
export async function cancelOrder(filter) {
  const order = await Order.findOneAndUpdate(
    { $and: [filter, { status: { $ne: "Cancelled" } }] },
    { status: "Cancelled" },
    { new: true }
  );
  if (order) await releaseStock(order.items);
  return order;
}

export async function cancelAbandonedOrders(ttlMinutes) {
  const cutoff = Date.now() - ttlMinutes * 60 * 1000;
  const stale = await Order.find({ paymentMethod: "Stripe", payment: false, status: { $ne: "Cancelled" }, date: { $lt: cutoff } }, "_id");
  let cancelled = 0;
  for (const { _id } of stale) {
    if (await cancelOrder({ _id, payment: false })) cancelled++;
  }
  return cancelled;
}
