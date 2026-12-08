import { Router } from "express";
import { requireAuth, requirePermission } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validate.js";
import * as masterDataController from "./masterData.controller.js";
import {
  assignCallerSchema,
  createMasterRecordSchema,
  deleteMasterRecordsSchema,
  masterDataListQuerySchema,
  pushToLeadSchema,
  recordIdParamsSchema,
  updateMasterRecordSchema,
  verifyMasterRecordsSchema,
} from "./masterData.validator.js";

export const masterDataRouter = Router();

masterDataRouter.use(requireAuth);

masterDataRouter.get(
  "/",
  requirePermission("master_data", "read"),
  validateRequest({ query: masterDataListQuerySchema }),
  masterDataController.listRecords,
);

masterDataRouter.post(
  "/",
  requirePermission("master_data", "write"),
  validateRequest({ body: createMasterRecordSchema }),
  masterDataController.createRecord,
);

masterDataRouter.patch(
  "/:id",
  requirePermission("master_data", "write"),
  validateRequest({ params: recordIdParamsSchema, body: updateMasterRecordSchema }),
  masterDataController.updateRecord,
);

masterDataRouter.post(
  "/verify",
  requirePermission("master_data", "write"),
  validateRequest({ body: verifyMasterRecordsSchema }),
  masterDataController.verifyRecords,
);

masterDataRouter.post(
  "/assign",
  requirePermission("master_data", "assign"),
  validateRequest({ body: assignCallerSchema }),
  masterDataController.assignRecords,
);

masterDataRouter.post(
  "/push-to-lead",
  requirePermission("master_data", "write"),
  validateRequest({ body: pushToLeadSchema }),
  masterDataController.pushToLead,
);

masterDataRouter.post(
  "/delete",
  requirePermission("master_data", "delete"),
  validateRequest({ body: deleteMasterRecordsSchema }),
  masterDataController.deleteRecords,
);
