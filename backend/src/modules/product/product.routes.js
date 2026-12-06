import { Router } from "express";
import { adminAuth } from "../../middlewares/auth.middleware.js";
import { extraImages, productImages } from "../../middlewares/upload.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { wrap } from "../../utils/async-handler.js";
import * as controller from "./product.controller.js";
import * as schemas from "./product.validation.js";

const router = Router();

// Order matters: auth first (cheap), then the upload, then validation of the text fields.
router.post("/add-product", adminAuth, productImages, validate(schemas.addProductSchema), wrap(controller.addProduct));
router.put("/update", adminAuth, validate(schemas.updateProductSchema), wrap(controller.updateProduct));
router.post("/add-images", adminAuth, extraImages, validate(schemas.addImagesSchema), wrap(controller.addImages));
router.post("/remove-image", adminAuth, validate(schemas.removeImageSchema), wrap(controller.removeImage));
router.post("/remove", adminAuth, validate(schemas.removeProductSchema), wrap(controller.removeProduct));

router.get("/single", validate(schemas.singleProductSchema), wrap(controller.singleProduct));
router.get("/related", validate(schemas.relatedSchema), wrap(controller.relatedProducts));
router.get("/search", validate(schemas.searchSchema), wrap(controller.searchProducts));
router.get("/list", wrap(controller.listProducts));

export default router;
