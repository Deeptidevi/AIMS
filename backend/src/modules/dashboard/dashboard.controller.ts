import type { NextFunction, Request, Response } from "express";
import * as dashboardService from "./dashboard.service.js";
import type { MasterDashboardFilter } from "./dashboard.validator.js";

export async function getMasterDashboard(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const filter = req.query as unknown as MasterDashboardFilter;
    const data = await dashboardService.getMasterDashboardData(filter);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}
