import { Router } from "express";
import { requireAuth, requirePermission } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validate.js";
import * as exportsController from "./exports.controller.js";
import { exportMasterDataQuerySchema } from "./exports.validator.js";

export const exportsRouter = Router();

exportsRouter.use(requireAuth);

exportsRouter.get(
  "/master-data",
  requirePermission("master_data", "read"),
  validateRequest({ query: exportMasterDataQuerySchema }),
  exportsController.exportMasterData,
);
