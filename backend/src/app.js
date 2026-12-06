import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import mongoose from "mongoose";
import * as routers from "./modules/index.routes.js";
import { allowedOrigins } from "./config/env.js";
import { errorHandler, notFound } from "./middlewares/error.middleware.js";
import { stripeWebhook } from "./modules/order/order.controller.js";
import { wrap } from "./utils/async-handler.js";
import { openApiSpec } from "./docs/openapi.js";
import { observability } from "./middlewares/observability.middleware.js";
import { invalidateCatalogOnWrite } from "./middlewares/cache-invalidation.middleware.js";
import { renderMetrics } from "./utils/metrics.js";

// Express resets req.baseUrl inside error handlers; the metrics middleware needs the full route pattern.
const mountedAt = (prefix) => (req, res, next) => {
  req.metricsBase = prefix;
  next();
};

// Builds the app without starting it (no DB, no listen) so the tests can use it too.
export const createApp = () => {
  const app = express();

  app.set("trust proxy", 1); // behind Vercel/nginx/Railway: real client IP for rate limiting
  app.use(observability);
  app.use(helmet({ contentSecurityPolicy: false })); // JSON API; CSP would only break Swagger UI
  app.use(
    cors({
      origin: (origin, callback) =>
        !origin || allowedOrigins().includes(origin)
          ? callback(null, true)
          : callback(new Error("Not allowed by CORS")),
    })
  );

  // Before express.json(): Stripe signs the raw bytes.
  app.post("/api/order/webhook", express.raw({ type: "application/json" }), wrap(stripeWebhook));

  app.use(express.json({ limit: "100kb" }));

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.AUTH_RATE_LIMIT) || 50,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many attempts, try again later" },
  });
  app.post(["/api/user/login", "/api/user/register", "/api/user/admin", "/api/user/forgot-password", "/api/user/reset-password"], limiter);

  app.use(invalidateCatalogOnWrite);

  // liveness: the process is up. readiness: the database is reachable.
  app.get("/health", (req, res) => res.json({ status: "ok" }));
  app.get("/health/ready", (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ status: ready ? "ready" : "not_ready", db: ready ? "up" : "down" });
  });
  // Prometheus endpoint. METRICS_TOKEN => "Authorization: Bearer <token>"; hidden in production without a token.
  app.get("/metrics", (req, res) => {
    const token = process.env.METRICS_TOKEN;
    if (!token && process.env.NODE_ENV === "production") return res.status(404).json({ success: false, message: "Not Found" });
    if (token && req.headers.authorization !== `Bearer ${token}`) return res.status(401).json({ success: false, message: "Unauthorized" });
    res.type("text/plain; version=0.0.4").send(renderMetrics());
  });
  app.get("/docs.json", (req, res) => res.json(openApiSpec));
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use("/api/user", mountedAt("/api/user"), routers.userRouter);
  app.use("/api/product", mountedAt("/api/product"), routers.productRouter);
  app.use("/api/cart", mountedAt("/api/cart"), routers.cartRouter);
  app.use("/api/order", mountedAt("/api/order"), routers.orderRouter);

  app.use("/api/review", mountedAt("/api/review"), routers.reviewRouter);
  app.use("/api/wishlist", mountedAt("/api/wishlist"), routers.wishlistRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
};
