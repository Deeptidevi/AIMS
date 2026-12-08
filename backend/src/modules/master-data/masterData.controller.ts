import type { NextFunction, Request, Response } from "express";
import * as masterDataService from "./masterData.service.js";
import type {
  AssignCallerInput,
  CreateMasterRecordInput,
  DeleteMasterRecordsInput,
  MasterDataListQuery,
  PushToLeadInput,
  UpdateMasterRecordInput,
  VerifyMasterRecordsInput,
} from "./masterData.validator.js";

function extractMeta(req: Request): masterDataService.RequestMeta {
  return {
    ipAddress: req.clientIp,
    userAgent: req.header("user-agent") ?? null,
    requestId: req.requestId,
  };
}

export async function listRecords(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = req.query as unknown as MasterDataListQuery;
    const data = await masterDataService.getMasterDataOverview(query);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createRecord(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as CreateMasterRecordInput;
    const record = await masterDataService.createMasterRecord(
      req.auth!,
      body,
      extractMeta(req),
    );
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

export async function updateRecord(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params as { id: string };
    const body = req.body as UpdateMasterRecordInput;
    const record = await masterDataService.updateMasterRecord(
      req.auth!,
      id,
      body,
      extractMeta(req),
    );
    res.status(200).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

export async function verifyRecords(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as VerifyMasterRecordsInput;
    const result = await masterDataService.verifyMasterRecords(
      req.auth!,
      body,
      extractMeta(req),
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function assignRecords(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as AssignCallerInput;
    const result = await masterDataService.assignCallerToRecords(
      req.auth!,
      body,
      extractMeta(req),
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function pushToLead(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as PushToLeadInput;
    const result = await masterDataService.pushRecordsToLead(
      req.auth!,
      body,
      extractMeta(req),
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function deleteRecords(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as DeleteMasterRecordsInput;
    const result = await masterDataService.softDeleteMasterRecords(
      req.auth!,
      body,
      extractMeta(req),
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
