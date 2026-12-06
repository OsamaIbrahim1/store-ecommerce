import Product from "../../../db/models/product.model.js";
import User from "../../../db/models/user.model.js";
import { httpError } from "../../utils/async-handler.js";

export const getWishlist = async (req, res) => {
  const user = await User.findById(req.userId, "wishlist").populate("wishlist");
  if (!user) throw httpError(404, "User not found");
  // a product deleted by the admin leaves a null behind
  res.json({ success: true, products: user.wishlist.filter(Boolean) });
};

export const addToWishlist = async (req, res) => {
  const { productId } = req.params;
  if (!(await Product.exists({ _id: productId }))) throw httpError(404, "Product not found");
  await User.updateOne({ _id: req.userId }, { $addToSet: { wishlist: productId } });
  res.json({ success: true, message: "Added to wishlist" });
};

export const removeFromWishlist = async (req, res) => {
  await User.updateOne({ _id: req.userId }, { $pull: { wishlist: req.params.productId } });
  res.json({ success: true, message: "Removed from wishlist" });
};

export const wishlistIds = async (req, res) => {
  const user = await User.findById(req.userId, "wishlist").lean();
  res.json({ success: true, ids: (user?.wishlist || []).map(String) });
};
