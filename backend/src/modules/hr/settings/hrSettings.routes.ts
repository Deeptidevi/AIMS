import { Router, type NextFunction, type Request, type Response } from "express";
import { hasPermission, requireAuth, requirePermission } from "../../../middleware/auth.js";
import { validateRequest } from "../../../middleware/validate.js";
import { ForbiddenError, UnauthorizedError } from "../../../utils/errors.js";
import * as hrSettingsController from "./hrSettings.controller.js";
import {
  updateHrExecutivePermissionsSchema,
  updateHrSettingsSchema,
  updatePptCriteriaSchema,
  uploadCompanyLogoSchema,
} from "./hrSettings.validator.js";

const hrSettingsRouter = Router();

function requireAnyHrLogoReadPermission(req: Request, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(new UnauthorizedError("Authentication required"));
    return;
  }

  const allowed =
    hasPermission(req.auth.permissions, "hr:settings", "manage") ||
    hasPermission(req.auth.permissions, "hr:dashboard", "read") ||
    hasPermission(req.auth.permissions, "hr:idcards", "manage");

  if (!allowed) {
    next(
      new ForbiddenError(
        `Missing HR permission to view company branding for profile ${req.auth.activeRole.code}`,
      ),
    );
    return;
  }

  next();
}

hrSettingsRouter.use(requireAuth);

hrSettingsRouter.get("/logo", requireAnyHrLogoReadPermission, hrSettingsController.streamLogoHandler);

hrSettingsRouter.get(
  "/",
  requirePermission("hr:settings", "manage"),
  hrSettingsController.getSettingsHandler,
);

hrSettingsRouter.put(
  "/",
  requirePermission("hr:settings", "manage"),
  validateRequest({ body: updateHrSettingsSchema }),
  hrSettingsController.updateSettingsHandler,
);

hrSettingsRouter.post(
  "/logo",
  requirePermission("hr:settings", "manage"),
  validateRequest({ body: uploadCompanyLogoSchema }),
  hrSettingsController.uploadLogoHandler,
);

hrSettingsRouter.delete(
  "/logo",
  requirePermission("hr:settings", "manage"),
  hrSettingsController.deleteLogoHandler,
);

hrSettingsRouter.put(
  "/ppt-criteria",
  requirePermission("hr:settings", "manage"),
  validateRequest({ body: updatePptCriteriaSchema }),
  hrSettingsController.updatePptCriteriaHandler,
);

hrSettingsRouter.put(
  "/roles/hr-executive/permissions",
  requirePermission("hr:settings", "manage"),
  validateRequest({ body: updateHrExecutivePermissionsSchema }),
  hrSettingsController.updateHrExecutivePermissionsHandler,
);

export { hrSettingsRouter };
