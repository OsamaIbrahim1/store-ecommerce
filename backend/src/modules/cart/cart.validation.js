import Joi from "joi";
import { SIZES } from "../../../db/models/product.model.js";

const itemId = Joi.string().hex().length(24).required();
const size = Joi.string().valid(...SIZES).required();

export const addSchema = { body: Joi.object({ itemId, size }) };
export const updateSchema = {
  body: Joi.object({ itemId, size, quantity: Joi.number().integer().min(0).max(99).required() }),
};
