import Joi from "joi";
import { SIZES } from "../../../db/models/product.model.js";
import { ORDER_STATUSES } from "../../../db/models/order.model.js";

const objectId = Joi.string().hex().length(24);

// Only the product id, size and quantity are read from the client. Name, price and images are
// loaded from the database, and extra fields (the frontend sends the whole product) are dropped.
const orderBody = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        _id: objectId.required(),
        size: Joi.string().valid(...SIZES).required(),
        quantity: Joi.number().integer().min(1).max(99).required(),
      })
    )
    .min(1)
    .max(50)
    .required(),
  address: Joi.object({
    firstName: Joi.string().trim().max(60).required(),
    lastName: Joi.string().trim().max(60).required(),
    email: Joi.string().trim().email().required(),
    street: Joi.string().trim().max(200).required(),
    city: Joi.string().trim().max(80).required(),
    state: Joi.string().trim().max(80).required(),
    zipcode: Joi.alternatives(Joi.string().trim().max(20), Joi.number()).required(),
    country: Joi.string().trim().max(80).required(),
    phone: Joi.alternatives(Joi.string().trim().max(25), Joi.number()).required(),
  }).required(),
});

export const placeOrderSchema = { body: orderBody };

export const verifyStripeSchema = {
  body: Joi.object({
    orderId: objectId.required(),
    success: Joi.string().valid("true", "false").required(),
    sessionId: Joi.string().max(200),
  }),
};

export const updateStatusSchema = {
  body: Joi.object({
    orderId: objectId.required(),
    status: Joi.string().valid(...ORDER_STATUSES).required(),
  }),
};

export const listOrdersSchema = {
  body: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    size: Joi.number().integer().min(1).max(100).default(20),
    status: Joi.string().valid(...ORDER_STATUSES),
  }),
};
export const cancelSchema = { body: Joi.object({ orderId: objectId.required() }) };
export const statsSchema = { query: Joi.object({ days: Joi.number().integer().min(7).max(90).default(14) }) };
