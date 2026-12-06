import mongoose from "mongoose";

export const ORDER_STATUSES = ["Order Placed", "Packing", "Shipping", "Out for delivery", "Delivered", "Cancelled"];

const orderSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    // Snapshot of what was bought and at what price, so later price changes never rewrite history.
    items: { type: Array, required: true },
    amount: { type: Number, required: true },
    address: { type: Object, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: "Order Placed" },
    paymentMethod: { type: String, enum: ["COD", "Stripe"], required: true },
    payment: { type: Boolean, required: true, default: false },
    stripeSessionId: { type: String },
    date: { type: Number, required: true },
  },
  { timestamps: true }
);

export default mongoose.models.Order || mongoose.model("Order", orderSchema);
