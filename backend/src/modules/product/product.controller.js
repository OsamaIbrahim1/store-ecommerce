import Product from "../../../db/models/product.model.js";
import { SIZES } from "../../../db/models/product.model.js";
import { deleteImage, discardFiles, uploadImage } from "../../utils/cloudinary.js";
import { httpError } from "../../utils/async-handler.js";
import { cache } from "../../utils/cache.js";

const MAX_IMAGES = 6;
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ttl = () => Number(process.env.CACHE_TTL_SECONDS) || 60;

async function uploadAll(files) {
  try {
    return await Promise.all(files.map((file) => uploadImage(file)));
  } catch (err) {
    await discardFiles(files);
    if (err.status) throw err; // our own 400/503, keep the message
    throw httpError(502, "Image upload failed");
  }
}

export const addProduct = async (req, res) => {
  const files = ["image1", "image2", "image3", "image4"]
    .map((field) => req.files?.[field]?.[0])
    .filter(Boolean);
  if (files.length === 0) throw httpError(400, "At least one product image is required");

  const image = await uploadAll(files);
  const product = await Product.create({ ...req.body, image, date: Date.now() });
  res.status(201).json({ success: true, message: "Product added successfully", product });
};

export const updateProduct = async (req, res) => {
  const { id, ...changes } = req.body;
  const product = await Product.findByIdAndUpdate(id, changes, { new: true, runValidators: true });
  if (!product) throw httpError(404, "Product not found");
  res.json({ success: true, message: "Product updated", product });
};

export const addImages = async (req, res) => {
  const files = req.files || [];
  if (files.length === 0) throw httpError(400, "Choose at least one image");
  const product = await Product.findById(req.body.id, "image");
  if (!product) {
    await discardFiles(files);
    throw httpError(404, "Product not found");
  }
  if (product.image.length + files.length > MAX_IMAGES) {
    await discardFiles(files);
    throw httpError(400, `A product can have at most ${MAX_IMAGES} images`);
  }
  const uploaded = await uploadAll(files);
  const updated = await Product.findByIdAndUpdate(req.body.id, { $push: { image: { $each: uploaded } } }, { new: true });
  res.json({ success: true, message: "Images added", product: updated });
};

export const removeImage = async (req, res) => {
  const { id, index } = req.body; // by position: a stored data URI can be too large to send back in JSON
  const product = await Product.findById(id, "image");
  if (!product) throw httpError(404, "Product not found");
  const url = product.image[index];
  if (!url) throw httpError(404, "Image not found on this product");
  if (product.image.length <= 1) throw httpError(400, "A product needs at least one image");
  const updated = await Product.findByIdAndUpdate(id, { $pull: { image: url } }, { new: true });
  await deleteImage(url);
  res.json({ success: true, message: "Image removed", product: updated });
};

// Full catalogue, kept for the storefront's existing consumers.
export const listProducts = async (req, res) => {
  const products = await cache.wrap("catalog:list", ttl(), () => Product.find().sort({ date: -1 }).lean());
  res.json({ success: true, products });
};

// Filters + sorting + pagination done in MongoDB.
export const searchProducts = async (req, res) => {
  const { q, category, subCategory, sizes, minPrice, maxPrice, bestseller, inStock, sort, page, size } = req.query;

  const filter = {};
  if (q) filter.name = { $regex: escapeRegex(q), $options: "i" };
  if (category?.length) filter.category = { $in: category };
  if (subCategory?.length) filter.subCategory = { $in: subCategory };
  if (sizes?.length) filter.sizes = { $in: sizes.filter((s) => SIZES.includes(s)) };
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = { ...(minPrice !== undefined && { $gte: minPrice }), ...(maxPrice !== undefined && { $lte: maxPrice }) };
  }
  if (bestseller) filter.bestseller = true;
  if (inStock) filter.stock = { $gt: 0 };

  const order = {
    newest: { date: -1 },
    price_asc: { price: 1, _id: 1 },
    price_desc: { price: -1, _id: 1 },
    rating: { rating: -1, reviewCount: -1, _id: 1 },
  }[sort];

  const key = `catalog:search:${JSON.stringify([filter, sort, page, size])}`;
  const result = await cache.wrap(key, ttl(), async () => {
    const [products, total] = await Promise.all([
      Product.find(filter).sort(order).skip((page - 1) * size).limit(size).lean(),
      Product.countDocuments(filter),
    ]);
    return { products, total, page, pages: Math.max(1, Math.ceil(total / size)) };
  });
  res.json({ success: true, ...result });
};

export const relatedProducts = async (req, res) => {
  const { productId, limit } = req.query;
  const product = await Product.findById(productId, "category subCategory");
  if (!product) throw httpError(404, "Product not found");
  const products = await cache.wrap(`catalog:related:${productId}:${limit}`, ttl(), () =>
    Product.find({ _id: { $ne: productId }, category: product.category })
      // same sub category first, then the best rated
      .sort({ rating: -1, date: -1 })
      .limit(limit * 3)
      .lean()
      .then((rows) =>
        rows
          .sort((a, b) => Number(b.subCategory === product.subCategory) - Number(a.subCategory === product.subCategory))
          .slice(0, limit)
      )
  );
  res.json({ success: true, products });
};

export const removeProduct = async (req, res) => {
  const product = await Product.findByIdAndDelete(req.body.id);
  if (!product) throw httpError(404, "Product not found");
  await Promise.all(product.image.map(deleteImage));
  res.json({ success: true, message: "Product removed successfully" });
};

export const singleProduct = async (req, res) => {
  const product = await Product.findById(req.query.productId);
  if (!product) throw httpError(404, "Product not found");
  res.json({ success: true, product });
};
