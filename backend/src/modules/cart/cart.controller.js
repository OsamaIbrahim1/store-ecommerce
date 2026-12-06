import Product from "../../../db/models/product.model.js";
import User from "../../../db/models/user.model.js";
import { httpError } from "../../utils/async-handler.js";

async function assertSellable(itemId, size) {
  const product = await Product.findById(itemId, "sizes stock");
  if (!product) throw httpError(404, "Product not found");
  if (!product.sizes.includes(size)) throw httpError(400, "This size is not available");
  if (product.stock < 1) throw Object.assign(httpError(409, "This product is out of stock"), { code: "OUT_OF_STOCK" });
}

// $inc / $set on a single path are atomic, so two quick clicks can't overwrite each other
// (the old read-modify-write of the whole cart object lost updates).
export const addToCart = async (req, res) => {
  const { itemId, size } = req.body;
  await assertSellable(itemId, size);
  await User.updateOne({ _id: req.userId }, { $inc: { [`cartData.${itemId}.${size}`]: 1 } });
  res.json({ success: true, message: "Added to cart" });
};

export const updateCart = async (req, res) => {
  const { itemId, size, quantity } = req.body;
  await assertSellable(itemId, size);
  await User.updateOne({ _id: req.userId }, { $set: { [`cartData.${itemId}.${size}`]: quantity } });
  res.json({ success: true, message: "Cart updated" });
};

export const getUserCart = async (req, res) => {
  const user = await User.findById(req.userId, "cartData");
  if (!user) throw httpError(404, "User not found");
  res.json({ success: true, cartData: user.cartData });
};
