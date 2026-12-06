import { logger } from "../utils/logger.js";
import { captureException } from "../utils/error-tracking.js";
import { inc } from "../utils/metrics.js";

// Single place that turns any error into { success:false, message } with the right status.
export const notFound = (req, res) =>
  res.status(404).json({ success: false, message: "Not Found" });

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let status = Number(err.status) || 500;
  let message = err.message || "Internal server error";

  if (err.code === 11000) {
    status = 409;
    message = "Already exists";
  } else if (err.name === "MulterError") {
    status = 400;
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid JSON body";
  }

  if (status >= 500) {
    // keep the stack for the logs, never send it to the client
    logger.error("unhandled error", { requestId: req.id, path: req.originalUrl?.split("?")[0], error: err });
    inc("errors_total", { type: "unhandled" });
    captureException(err instanceof Error ? err : new Error(message), { requestId: req.id, path: req.originalUrl });
    message = "Internal server error";
  }

  if (err.retryAfter) res.set("Retry-After", String(err.retryAfter));
  res.status(status).json({
    success: false,
    message,
    // machine-readable reason, e.g. ACCOUNT_LOCKED
    ...(typeof err.code === "string" && /^[A-Z_]+$/.test(err.code) && { code: err.code }),
  });
};
