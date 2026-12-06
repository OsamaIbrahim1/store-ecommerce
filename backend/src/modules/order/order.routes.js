import { Router } from "express";
import { adminAuth, authUser } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { wrap } from "../../utils/async-handler.js";
import * as controller from "./order.controller.js";
import * as schemas from "./order.validation.js";

const router = Router();

// admin
router.post("/list", adminAuth, validate(schemas.listOrdersSchema), wrap(controller.allOrders));
router.get("/admin/stats", adminAuth, validate(schemas.statsSchema), wrap(controller.adminStats));
router.post("/status", adminAuth, validate(schemas.updateStatusSchema), wrap(controller.updateOrderStatus));

// customer
router.post("/place", authUser, validate(schemas.placeOrderSchema), wrap(controller.placeOrder));
router.post("/stripe", authUser, validate(schemas.placeOrderSchema), wrap(controller.placeOrderStripe));
router.post("/verifyStripe", authUser, validate(schemas.verifyStripeSchema), wrap(controller.verifyStripe));
router.post("/cancel", authUser, validate(schemas.cancelSchema), wrap(controller.cancelMyOrder));
router.post("/userorders", authUser, wrap(controller.userOrders));

export default router;
