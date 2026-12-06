import mongoose from "mongoose";
import Review from "../../../db/models/review.model.js";
import Product from "../../../db/models/product.model.js";
import Order from "../../../db/models/order.model.js";
import User from "../../../db/models/user.model.js";
import { httpError } from "../../utils/async-handler.js";

// Only customers whose order with this product was delivered can review it.
const hasBought = (userId, productId) =>
  Order.exists({ userId, status: "Delivered", "items._id": String(productId) });

async function refreshRating(productId) {
  const [stats] = await Review.aggregate([
    { $match: { productId: new mongoose.Types.ObjectId(productId) } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    { rating: stats ? Math.round(stats.avg * 10) / 10 : 0, reviewCount: stats?.count || 0 }
  );
}

export const saveReview = async (req, res) => {
  const { productId, rating, comment } = req.body;
  if (!(await Product.exists({ _id: productId }))) throw httpError(404, "Product not found");
  if (!(await hasBought(req.userId, productId))) {
    throw Object.assign(httpError(403, "You can review a product after your order is delivered"), { code: "NOT_PURCHASED" });
  }
  const user = await User.findById(req.userId, "name");
  // one review per customer and product: sending again edits it
  const review = await Review.findOneAndUpdate(
    { productId, userId: req.userId },
    { rating, comment, userName: user?.name || "Customer" },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  await refreshRating(productId);
  res.status(201).json({ success: true, message: "Review saved", review });
};

export const listReviews = async (req, res) => {
  const { productId, page, size } = req.query;
  const [reviews, total] = await Promise.all([
    Review.find({ productId }).sort({ createdAt: -1 }).skip((page - 1) * size).limit(size).lean(),
    Review.countDocuments({ productId }),
  ]);
  res.json({ success: true, reviews, total, page, pages: Math.max(1, Math.ceil(total / size)) });
};

export const eligibility = async (req, res) => {
  const { productId } = req.query;
  const [bought, mine] = await Promise.all([
    hasBought(req.userId, productId),
    Review.findOne({ productId, userId: req.userId }).lean(),
  ]);
  res.json({ success: true, canReview: Boolean(bought), review: mine || null });
};

export const deleteMyReview = async (req, res) => {
  const { productId } = req.params;
  const removed = await Review.findOneAndDelete({ productId, userId: req.userId });
  if (!removed) throw httpError(404, "Review not found");
  await refreshRating(productId);
  res.json({ success: true, message: "Review deleted" });
};
