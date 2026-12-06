import { Router } from "express";
import { authUser } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { wrap } from "../../utils/async-handler.js";
import * as controller from "./cart.controller.js";
import * as schemas from "./cart.validation.js";

const router = Router();

router.post("/get", authUser, wrap(controller.getUserCart));
router.post("/add", authUser, validate(schemas.addSchema), wrap(controller.addToCart));
router.post("/update", authUser, validate(schemas.updateSchema), wrap(controller.updateCart));

export default router;
