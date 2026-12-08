import { Router } from "express";
import { checkDatabaseHealth } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { authRouter } from "../modules/auth/auth.routes.js";
import { dashboardRouter } from "../modules/dashboard/dashboard.routes.js";
import { exportsRouter } from "../modules/exports/exports.routes.js";
import { importsRouter } from "../modules/imports/imports.routes.js";
import { masterDataRouter } from "../modules/master-data/masterData.routes.js";
import { usersRouter } from "../modules/users/users.routes.js";
import { hrRouter } from "../modules/hr/index.js";

export const apiRouter = Router();

async function healthHandler(_req: import("express").Request, res: import("express").Response) {
  const db = await checkDatabaseHealth();
  const statusCode = db.connected ? 200 : 503;

  res.status(statusCode).json({
    success: db.connected,
    status: db.connected ? "ok" : "degraded",
    service: "aim-sales-journey-backend",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    database: db,
  });
}

apiRouter.get("/health", healthHandler);
apiRouter.get("/v1/health", healthHandler);

apiRouter.use("/v1/auth", authRouter);
apiRouter.use("/v1/users", usersRouter);
apiRouter.use("/v1/dashboard", dashboardRouter);
apiRouter.use("/v1/master-data", masterDataRouter);
apiRouter.use("/v1/imports", importsRouter);
apiRouter.use("/v1/exports", exportsRouter);
apiRouter.use("/v1/hr", hrRouter);

apiRouter.get("/v1/system/status", requireAuth, (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      phase: "Module 2 — Master Data",
      activeProfile: req.auth!.activeRole,
      userId: req.auth!.user.id,
      modulesReady: ["auth", "users", "dashboard", "master-data", "imports", "exports"],
      modulesPending: [
        "content-table",
        "targets",
        "lead-d1",
        "c1-connect",
        "c2-clarity",
        "c3-collaboration",
        "c4-customer",
        "caller-profile",
      ],
    },
  });
});
