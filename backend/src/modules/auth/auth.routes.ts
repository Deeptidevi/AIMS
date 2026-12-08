import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validate.js";
import * as authController from "./auth.controller.js";
import { changePasswordSchema, loginSchema, switchProfileSchema } from "./auth.validator.js";

export const authRouter = Router();

authRouter.post("/login", validateRequest({ body: loginSchema }), authController.login);
authRouter.post("/logout", requireAuth, authController.logout);
authRouter.get("/me", requireAuth, authController.me);
authRouter.post(
  "/switch-profile",
  requireAuth,
  validateRequest({ body: switchProfileSchema }),
  authController.switchProfile,
);
authRouter.post(
  "/change-password",
  requireAuth,
  validateRequest({ body: changePasswordSchema }),
  authController.changePassword,
);
