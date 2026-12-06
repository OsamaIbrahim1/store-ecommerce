import { Router } from "express";
import { authUser } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { wrap } from "../../utils/async-handler.js";
import * as controller from "./review.controller.js";
import * as schemas from "./review.validation.js";

const router = Router();

router.get("/", validate(schemas.listReviewsSchema), wrap(controller.listReviews));
router.get("/eligibility", authUser, validate(schemas.eligibilitySchema), wrap(controller.eligibility));
router.post("/", authUser, validate(schemas.createReviewSchema), wrap(controller.saveReview));
router.delete("/:productId", authUser, validate(schemas.deleteReviewSchema), wrap(controller.deleteMyReview));

export default router;
