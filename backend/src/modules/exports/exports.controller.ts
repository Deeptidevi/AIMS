import type { NextFunction, Request, Response } from "express";
import * as exportsService from "./exports.service.js";
import type { ExportMasterDataQuery } from "./exports.validator.js";

export async function exportMasterData(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = req.query as unknown as ExportMasterDataQuery;
    const file = await exportsService.exportMasterDataFile(req.auth!, query, {
      ipAddress: req.clientIp,
      userAgent: req.header("user-agent") ?? null,
      requestId: req.requestId,
    });

    res.setHeader("Content-Type", file.mimeType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${file.fileName}"`,
    );
    res.status(200).send(file.buffer);
  } catch (err) {
    next(err);
  }
}
