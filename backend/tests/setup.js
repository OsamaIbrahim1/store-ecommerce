import { beforeAll, afterAll, beforeEach } from "vitest";
import mongoose from "mongoose";

// Must be set before the app modules read process.env.
process.env.CONNECTION_URL_HOST = process.env.TEST_MONGO_URL || "mongodb://127.0.0.1:27017/forever_test";
process.env.JWT_SECRET = "test-jwt-secret-at-least-16-chars";
process.env.ADMIN_EMAIL = "admin@forever.test";
process.env.ADMIN_PASSWORD = "S3cret-admin-pass";
process.env.SALT_ROUNDS = "4"; // fast hashing in tests
process.env.AUTH_RATE_LIMIT = "10000";
process.env.DELIVERY_FEE = "10";
// Tests are hermetic: a developer's real .env must never reach Cloudinary, Redis or Sentry.
for (const key of ["CLOUD_NAME", "API_KEY", "API_SECRET", "REDIS_URL", "SENTRY_DSN", "METRICS_TOKEN", "SMTP_HOST"]) process.env[key] = "";
process.env.CACHE_DISABLED = "true"; // the cache test turns it on explicitly
process.env.LOG_LEVEL = "silent";
process.env.LOW_STOCK_THRESHOLD = "5";
process.env.MAX_LOGIN_ATTEMPTS = "3";
process.env.STRIPE_SECRET_KEY = "sk_test_dummy_key_for_signature_tests";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_secret";

beforeAll(async () => {
  await mongoose.connect(process.env.CONNECTION_URL_HOST);
});

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
