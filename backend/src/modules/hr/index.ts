import { Router } from "express";
import { hrSettingsRouter } from "./settings/hrSettings.routes.js";

const hrRouter = Router();

hrRouter.use("/settings", hrSettingsRouter);

export { hrRouter };
