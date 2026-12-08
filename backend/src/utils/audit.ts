import type { Prisma, PrismaClient } from "@prisma/client";

export type DbClient = PrismaClient | Prisma.TransactionClient;

export interface AuditEntryInput {
  actorId?: string | null;
  activeRoleId?: string | null;
  entityType: string;
  entityId: string;
  action: string;
  beforeJson?: Prisma.InputJsonValue;
  afterJson?: Prisma.InputJsonValue;
  metadataJson?: Prisma.InputJsonValue;
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

export async function recordAuditLog(db: DbClient, entry: AuditEntryInput) {
  return db.auditLog.create({
    data: {
      actorId: entry.actorId ?? null,
      activeRoleId: entry.activeRoleId ?? null,
      entityType: entry.entityType,
      entityId: entry.entityId,
      action: entry.action,
      beforeJson: entry.beforeJson,
      afterJson: entry.afterJson,
      metadataJson: entry.metadataJson,
      ipAddress: entry.ipAddress ?? null,
      userAgent: entry.userAgent ?? null,
      requestId: entry.requestId ?? null,
    },
  });
}
