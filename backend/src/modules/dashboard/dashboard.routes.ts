import { Router } from "express";
import { requireAuth, requirePermission } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validate.js";
import * as dashboardController from "./dashboard.controller.js";
import { masterDashboardQuerySchema } from "./dashboard.validator.js";

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get(
  "/master",
  requirePermission("dashboard", "read"),
  validateRequest({ query: masterDashboardQuerySchema }),
  dashboardController.getMasterDashboard,
);
