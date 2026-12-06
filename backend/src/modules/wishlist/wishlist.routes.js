import Joi from "joi";
import { Router } from "express";
import { authUser } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { wrap } from "../../utils/async-handler.js";
import * as controller from "./wishlist.controller.js";

const router = Router();
const byProduct = validate({ params: Joi.object({ productId: Joi.string().hex().length(24).required() }) });

router.get("/", authUser, wrap(controller.getWishlist));
router.get("/ids", authUser, wrap(controller.wishlistIds));
router.put("/:productId", authUser, byProduct, wrap(controller.addToWishlist));
router.delete("/:productId", authUser, byProduct, wrap(controller.removeFromWishlist));

export default router;
