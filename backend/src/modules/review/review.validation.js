import Joi from "joi";

const objectId = Joi.string().hex().length(24);

export const createReviewSchema = {
  body: Joi.object({
    productId: objectId.required(),
    rating: Joi.number().integer().min(1).max(5).required(),
    comment: Joi.string().trim().allow("").max(1000).default(""),
  }),
};
export const listReviewsSchema = {
  query: Joi.object({
    productId: objectId.required(),
    page: Joi.number().integer().min(1).default(1),
    size: Joi.number().integer().min(1).max(50).default(10),
  }),
};
export const eligibilitySchema = { query: Joi.object({ productId: objectId.required() }) };
export const deleteReviewSchema = { params: Joi.object({ productId: objectId.required() }) };
