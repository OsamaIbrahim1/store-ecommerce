import Joi from "joi";
import { SIZES } from "../../../db/models/product.model.js";

const objectId = Joi.string().hex().length(24);

// `sizes` arrives as a JSON string in multipart form data; this converts it to an array.
const sizesJson = Joi.string().custom((value, helpers) => {
  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch {
    return helpers.error("any.invalid");
  }
  const valid = Array.isArray(parsed) && parsed.length > 0 && parsed.every((s) => SIZES.includes(s));
  return valid ? [...new Set(parsed)] : helpers.error("any.invalid");
}, "sizes JSON").messages({ "any.invalid": `"sizes" must be a JSON array of ${SIZES.join(", ")}` });

// "Men,Women" -> ["Men","Women"]
const csv = Joi.string().custom((value) => value.split(",").map((v) => v.trim()).filter(Boolean), "csv");

export const addProductSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(120).required(),
    description: Joi.string().trim().min(1).max(2000).required(),
    price: Joi.number().positive().precision(2).required(),
    category: Joi.string().trim().required(),
    subCategory: Joi.string().trim().required(),
    sizes: sizesJson.required(),
    bestseller: Joi.boolean().default(false),
    stock: Joi.number().integer().min(0).max(100000).default(0),
  }),
};

// Every field optional: send only what changed.
export const updateProductSchema = {
  body: Joi.object({
    id: objectId.required(),
    name: Joi.string().trim().min(2).max(120),
    description: Joi.string().trim().min(1).max(2000),
    price: Joi.number().positive().precision(2),
    category: Joi.string().trim(),
    subCategory: Joi.string().trim(),
    sizes: Joi.alternatives(sizesJson, Joi.array().items(Joi.string().valid(...SIZES)).min(1)),
    bestseller: Joi.boolean(),
    stock: Joi.number().integer().min(0).max(100000),
  }).min(2),
};

export const addImagesSchema = { body: Joi.object({ id: objectId.required() }) };
export const removeImageSchema = {
  body: Joi.object({ id: objectId.required(), index: Joi.number().integer().min(0).max(20).required() }),
};
export const removeProductSchema = { body: Joi.object({ id: objectId.required() }) };
export const singleProductSchema = { query: Joi.object({ productId: objectId.required() }) };
export const relatedSchema = {
  query: Joi.object({ productId: objectId.required(), limit: Joi.number().integer().min(1).max(12).default(4) }),
};

export const searchSchema = {
  query: Joi.object({
    q: Joi.string().trim().max(80),
    category: csv,
    subCategory: csv,
    sizes: csv,
    minPrice: Joi.number().min(0),
    maxPrice: Joi.number().min(0),
    bestseller: Joi.boolean(),
    inStock: Joi.boolean(),
    sort: Joi.string().valid("newest", "price_asc", "price_desc", "rating").default("newest"),
    page: Joi.number().integer().min(1).default(1),
    size: Joi.number().integer().min(1).max(48).default(12),
  }),
};
