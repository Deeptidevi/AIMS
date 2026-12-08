import type { NextFunction, Request, Response } from "express";
import * as importsService from "./imports.service.js";
import type {
  CommitBatchInput,
  PreviewHeadersInput,
  StageImportInput,
  UpdateStagingRowInput,
} from "./imports.validator.js";

function extractMeta(req: Request) {
  return {
    ipAddress: req.clientIp,
    userAgent: req.header("user-agent") ?? null,
    requestId: req.requestId,
  };
}

export async function previewHeaders(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as PreviewHeadersInput;
    const result = await importsService.previewImportHeaders(body);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function stageBatch(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as StageImportInput;
    const batch = await importsService.stageImportBatch(
      req.auth!,
      body,
      extractMeta(req),
    );
    res.status(201).json({ success: true, data: batch });
  } catch (err) {
    next(err);
  }
}

export async function listBatches(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const batches = await importsService.listImportBatches();
    res.status(200).json({ success: true, data: batches });
  } catch (err) {
    next(err);
  }
}

export async function getBatch(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { batchId } = req.params as { batchId: string };
    const batch = await importsService.getImportBatchDetails(batchId);
    res.status(200).json({ success: true, data: batch });
  } catch (err) {
    next(err);
  }
}

export async function updateRow(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { batchId, rowId } = req.params as { batchId: string; rowId: string };
    const body = req.body as UpdateStagingRowInput;
    const result = await importsService.updateStagingRow(
      req.auth!,
      batchId,
      rowId,
      body,
      extractMeta(req),
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function commitBatch(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { batchId } = req.params as { batchId: string };
    const body = req.body as CommitBatchInput;
    const result = await importsService.commitImportBatch(
      req.auth!,
      batchId,
      body,
      extractMeta(req),
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
