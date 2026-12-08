import { Router } from "express";
import { requireAuth, requirePermission } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validate.js";
import * as importsController from "./imports.controller.js";
import {
  batchIdParamsSchema,
  commitBatchSchema,
  previewHeadersSchema,
  stageImportSchema,
  stagingRowParamsSchema,
  updateStagingRowSchema,
} from "./imports.validator.js";

export const importsRouter = Router();

importsRouter.use(requireAuth);

importsRouter.get("/", requirePermission("master_data", "read"), importsController.listBatches);

importsRouter.post(
  "/preview-headers",
  requirePermission("master_data", "write"),
  validateRequest({ body: previewHeadersSchema }),
  importsController.previewHeaders,
);

importsRouter.post(
  "/stage",
  requirePermission("master_data", "write"),
  validateRequest({ body: stageImportSchema }),
  importsController.stageBatch,
);

importsRouter.get(
  "/:batchId",
  requirePermission("master_data", "read"),
  validateRequest({ params: batchIdParamsSchema }),
  importsController.getBatch,
);

importsRouter.patch(
  "/:batchId/rows/:rowId",
  requirePermission("master_data", "write"),
  validateRequest({ params: stagingRowParamsSchema, body: updateStagingRowSchema }),
  importsController.updateRow,
);

importsRouter.post(
  "/:batchId/commit",
  requirePermission("master_data", "write"),
  validateRequest({ params: batchIdParamsSchema, body: commitBatchSchema }),
  importsController.commitBatch,
);
