import { assertEnv, stripeOrderTtlMinutes } from "./src/config/env.js";
import db_connection from "./db/connection.js";
import { createApp } from "./src/app.js";
import { logger } from "./src/utils/logger.js";
import { initErrorTracking, captureException } from "./src/utils/error-tracking.js";
import { cancelAbandonedOrders } from "./src/modules/order/order.service.js";

assertEnv();
await initErrorTracking();

const port = Number(process.env.PORT) || 4000;
await db_connection();

const server = createApp().listen(port, () => {
  logger.info("api listening", { port, docs: `http://localhost:${port}/docs` });
});

// Unpaid Stripe orders hold stock; give it back when the customer never finished paying.
const cleanup = setInterval(async () => {
  try {
    const cancelled = await cancelAbandonedOrders(stripeOrderTtlMinutes());
    if (cancelled) logger.info("abandoned orders cancelled", { cancelled });
  } catch (err) {
    logger.error("cleanup job failed", { error: err });
  }
}, 10 * 60 * 1000);
cleanup.unref();

process.on("unhandledRejection", (err) => {
  logger.error("unhandledRejection", { error: err });
  captureException(err instanceof Error ? err : new Error(String(err)));
});

const shutdown = () => {
  clearInterval(cleanup);
  server.close(() => process.exit(0));
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
