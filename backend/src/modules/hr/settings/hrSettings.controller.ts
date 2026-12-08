import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../../../utils/errors.js";
import * as hrSettingsService from "./hrSettings.service.js";
import type {
  UpdateHrExecutivePermissionsInput,
  UpdateHrSettingsInput,
  UpdatePptCriteriaInput,
  UploadCompanyLogoInput,
} from "./hrSettings.validator.js";

function extractActor(req: Request): hrSettingsService.HrRequestActor {
  if (!req.auth) {
    throw new UnauthorizedError("Authentication required");
  }

  return {
    actorId: req.auth.user.id,
    activeRoleId: req.auth.activeRole.id,
    ipAddress: req.ip ?? null,
    userAgent: req.header("user-agent") ?? null,
    requestId: req.requestId ?? null,
  };
}

export async function getSettingsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await hrSettingsService.getHrSettingsBundle();
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await hrSettingsService.updateHrSettings(
      req.body as UpdateHrSettingsInput,
      extractActor(req),
    );
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

export async function uploadLogoHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await hrSettingsService.uploadHrCompanyLogo(
      req.body as UploadCompanyLogoInput,
      extractActor(req),
    );
    res.status(201).json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

export async function streamLogoHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { buffer, mimeType } = await hrSettingsService.getHrCompanyLogoBytes();
    res.setHeader("Content-Type", mimeType);
    res.setHeader("Cache-Control", "private, max-age=300");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function deleteLogoHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await hrSettingsService.deleteHrCompanyLogo(extractActor(req));
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updatePptCriteriaHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await hrSettingsService.updatePptCriteria(
      req.body as UpdatePptCriteriaInput,
      extractActor(req),
    );
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateHrExecutivePermissionsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await hrSettingsService.updateHrExecutivePermissions(
      req.body as UpdateHrExecutivePermissionsInput,
      extractActor(req),
    );
    res.json({ ok: true, data });
  } catch (err) {
    next(err);
  }
}
