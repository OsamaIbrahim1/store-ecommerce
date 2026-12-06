import Stripe from "stripe";
import { httpError } from "../utils/async-handler.js";

let client;
export const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) throw httpError(503, "Online payments are not configured");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
};

export const constructWebhookEvent = (rawBody, signature) =>
  getStripe().webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
