import type { Prisma } from "@prisma/client";
import { recordAuditLog, type DbClient } from "./audit.js";

export interface HrAuditEntryInput {
  actorId?: string | null;
  activeRoleId?: string | null;
  module: string;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  beforeJson?: Prisma.InputJsonValue;
  afterJson?: Prisma.InputJsonValue;
  metadataJson?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

/**
 * Persists every HRMS mutation into both `HRActivityLog` (HR timeline)
 * and the platform-wide `AuditLog` (central compliance trail).
 */
export async function recordHrActivityAndAudit(db: DbClient, entry: HrAuditEntryInput) {
  const enrichedMetadata = {
    ...(entry.metadataJson ?? {}),
    module: entry.module,
    summary: entry.summary,
  } as Prisma.InputJsonValue;

  await db.hRActivityLog.create({
    data: {
      actorId: entry.actorId ?? null,
      activeRoleId: entry.activeRoleId ?? null,
      entityType: entry.entityType,
      entityId: entry.entityId,
      action: entry.action,
      beforeJson: entry.beforeJson,
      afterJson: entry.afterJson,
      metadataJson: enrichedMetadata,
      ipAddress: entry.ipAddress ?? null,
      requestId: entry.requestId ?? null,
    },
  });

  await recordAuditLog(db, {
    actorId: entry.actorId,
    activeRoleId: entry.activeRoleId,
    entityType: entry.entityType,
    entityId: entry.entityId,
    action: entry.action,
    beforeJson: entry.beforeJson,
    afterJson: entry.afterJson,
    metadataJson: enrichedMetadata,
    ipAddress: entry.ipAddress,
    userAgent: entry.userAgent,
    requestId: entry.requestId,
  });
}
