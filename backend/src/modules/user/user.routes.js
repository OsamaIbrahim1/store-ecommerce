import { Router } from "express";
import { adminAuth } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { wrap } from "../../utils/async-handler.js";
import * as controller from "./user.controller.js";
import * as schemas from "./user.validation.js";

const router = Router();

router.post("/register", validate(schemas.registerSchema), wrap(controller.registerUser));
router.post("/login", validate(schemas.loginSchema), wrap(controller.loginUser));
router.post("/admin", validate(schemas.adminLoginSchema), wrap(controller.loginAdmin));

router.post("/forgot-password", validate(schemas.forgotPasswordSchema), wrap(controller.forgotPassword));
router.post("/reset-password", validate(schemas.resetPasswordSchema), wrap(controller.resetPassword));
router.get("/admin/list", adminAuth, validate(schemas.listUsersSchema), wrap(controller.listUsers));

export default router;
