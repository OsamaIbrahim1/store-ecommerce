import dotenv from "dotenv";
import crypto from "node:crypto";

dotenv.config();

const REQUIRED = ["CONNECTION_URL_HOST", "JWT_SECRET", "ADMIN_EMAIL", "ADMIN_PASSWORD"];

// Fail fast at boot instead of failing on the first request.
export function assertEnv(env = process.env) {
  const missing = REQUIRED.filter((key) => !env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  if (env.JWT_SECRET.length < 16) {
    throw new Error("JWT_SECRET must be at least 16 characters");
  }
}

export const saltRounds = () => Number(process.env.SALT_ROUNDS) || 10;
export const deliveryFee = () => Number(process.env.DELIVERY_FEE ?? 10);
export const currency = () => (process.env.CURRENCY || "egp").toLowerCase();
export const frontendUrl = () => (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");

export const allowedOrigins = () =>
  (process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:5174")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

// Compares secrets without leaking, through timing, how many leading characters matched.
export const safeEqual = (a, b) => {
  const hash = (value) => crypto.createHash("sha256").update(String(value)).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
};

export const lowStockThreshold = () => Number(process.env.LOW_STOCK_THRESHOLD) || 5;
export const maxLoginAttempts = () => Number(process.env.MAX_LOGIN_ATTEMPTS) || 5;
export const loginLockMinutes = () => Number(process.env.LOGIN_LOCK_MINUTES) || 15;
export const statsTimezone = () => process.env.STATS_TIMEZONE || "Africa/Cairo";
// Unpaid Stripe orders older than this are cancelled and their stock released.
export const stripeOrderTtlMinutes = () => Number(process.env.STRIPE_ORDER_TTL_MINUTES) || 60;
