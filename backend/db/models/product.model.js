import mongoose from "mongoose";

export const SIZES = ["S", "M", "L", "XL", "XXL"];
export const CATEGORIES = ["Men", "Women", "Kids"];
export const SUB_CATEGORIES = ["Topwear", "Bottomwear", "Winterwear"];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    image: { type: [String], required: true },
    category: { type: String, required: true },
    subCategory: { type: String, required: true },
    sizes: { type: [String], required: true },
    bestseller: { type: Boolean, default: false },
    stock: { type: Number, default: 0, min: 0 }, // units available, shared by all sizes
    rating: { type: Number, default: 0, min: 0, max: 5 }, // average of the reviews, 1 decimal
    reviewCount: { type: Number, default: 0, min: 0 },
    date: { type: Number, required: true },
  },
  { timestamps: true }
);

productSchema.index({ category: 1, subCategory: 1, price: 1 });
productSchema.index({ date: -1 });

export default mongoose.models.Product || mongoose.model("Product", productSchema);
