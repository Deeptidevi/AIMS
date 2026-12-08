import { Prisma, type VerificationStatus } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import type { AuthenticatedContext } from "../../types/auth.js";
import { recordAuditLog } from "../../utils/audit.js";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../../utils/errors.js";
import {
  generateRecordCode,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
  normalizePhone,
  normalizeText,
  validateLeadRow,
} from "../../utils/recordValidation.js";
import type {
  AssignCallerInput,
  CreateMasterRecordInput,
  DeleteMasterRecordsInput,
  MasterDataListQuery,
  PushToLeadInput,
  UpdateMasterRecordInput,
  VerifyMasterRecordsInput,
} from "./masterData.validator.js";

const TX_OPTS = { maxWait: 10_000, timeout: 20_000 };

export interface RequestMeta {
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string;
}

export function buildMasterRecordWhere(
  query: Partial<MasterDataListQuery>,
): Prisma.MasterRecordWhereInput {
  const andConditions: Prisma.MasterRecordWhereInput[] = [{ deletedAt: null }];

  if (query.search) {
    const q = query.search.trim();
    const digits = q.replace(/\D/g, "");
    const orList: Prisma.MasterRecordWhereInput[] = [
      { recordCode: { contains: q, mode: "insensitive" } },
      { company: { name: { contains: q, mode: "insensitive" } } },
      { primaryContact: { fullName: { contains: q, mode: "insensitive" } } },
      { primaryContact: { email: { contains: q, mode: "insensitive" } } },
      { primaryContact: { phone: { contains: q, mode: "insensitive" } } },
    ];
    if (digits.length >= 4) {
      orList.push({ primaryContact: { normalizedPhone: { contains: digits } } });
    }
    andConditions.push({ OR: orList });
  }

  if (query.sector && query.sector !== "ALL") {
    andConditions.push({ company: { sector: query.sector } });
  }
  if (query.subSector && query.subSector !== "ALL") {
    andConditions.push({ company: { subSector: query.subSector } });
  }
  if (query.state && query.state !== "ALL") {
    andConditions.push({ company: { state: query.state } });
  }
  if (query.dataSource && query.dataSource !== "ALL") {
    andConditions.push({ dataSource: query.dataSource });
  }
  if (query.callerId && query.callerId !== "ALL") {
    if (query.callerId === "UNASSIGNED") {
      andConditions.push({ currentCallerId: null });
    } else {
      andConditions.push({ currentCallerId: query.callerId });
    }
  }
  if (query.verificationStatus) {
    andConditions.push({ verificationStatus: query.verificationStatus });
  }
  if (query.stage) {
    andConditions.push({ currentStage: query.stage });
  }

  return { AND: andConditions };
}

function buildOrderBy(
  sortBy: MasterDataListQuery["sortBy"],
  sortDir: MasterDataListQuery["sortDir"],
): Prisma.MasterRecordOrderByWithRelationInput {
  switch (sortBy) {
    case "companyName":
      return { company: { name: sortDir } };
    case "contactName":
      return { primaryContact: { fullName: sortDir } };
    case "sector":
      return { company: { sector: sortDir } };
    case "state":
      return { company: { state: sortDir } };
    case "recordCode":
      return { recordCode: sortDir };
    case "verificationStatus":
      return { verificationStatus: sortDir };
    case "currentStage":
      return { currentStage: sortDir };
    case "createdAt":
    default:
      return { createdAt: sortDir };
  }
}

function roundPct(num: number, den: number): number {
  if (den <= 0) return 0;
  return Math.round((num / den) * 1000) / 10;
}

export async function getMasterDataOverview(query: MasterDataListQuery) {
  const where = buildMasterRecordWhere(query);
  const skip = (query.page - 1) * query.pageSize;

  const [
    totalFiltered,
    records,
    kpiRows,
    filterOptionsRows,
    callers,
  ] = await Promise.all([
    prisma.masterRecord.count({ where }),
    prisma.masterRecord.findMany({
      where,
      skip,
      take: query.pageSize,
      orderBy: buildOrderBy(query.sortBy, query.sortDir),
      include: {
        company: true,
        primaryContact: true,
        currentCaller: {
          select: { id: true, fullName: true, designation: true },
        },
      },
    }),
    prisma.$queryRaw<
      Array<{
        total_data: number;
        verified: number;
        assigned: number;
        ready_to_lead: number;
        pushed_to_lead: number;
        incomplete: number;
      }>
    >(Prisma.sql`
      SELECT
        COUNT(*)::int AS total_data,
        COUNT(*) FILTER (WHERE mr.verification_status = 'VERIFIED')::int AS verified,
        COUNT(*) FILTER (WHERE mr.current_caller_id IS NOT NULL)::int AS assigned,
        COUNT(*) FILTER (
          WHERE mr.current_stage = 'MASTER'
            AND mr.verification_status = 'VERIFIED'
            AND (c.normalized_phone IS NOT NULL OR c.email IS NOT NULL)
        )::int AS ready_to_lead,
        COUNT(*) FILTER (WHERE mr.current_stage <> 'MASTER')::int AS pushed_to_lead,
        COUNT(*) FILTER (
          WHERE mr.verification_status = 'INCOMPLETE'
            OR mr.primary_contact_id IS NULL
            OR (c.normalized_phone IS NULL AND c.email IS NULL)
        )::int AS incomplete
      FROM master_records mr
      LEFT JOIN contacts c ON c.id = mr.primary_contact_id
      WHERE mr.deleted_at IS NULL
    `),
    prisma.$queryRaw<
      Array<{
        sectors: string[];
        sub_sectors: string[];
        states: string[];
        data_sources: string[];
      }>
    >(Prisma.sql`
      SELECT
        COALESCE(ARRAY_AGG(DISTINCT comp.sector) FILTER (WHERE comp.sector IS NOT NULL AND comp.sector <> ''), '{}') AS sectors,
        COALESCE(ARRAY_AGG(DISTINCT comp.sub_sector) FILTER (WHERE comp.sub_sector IS NOT NULL AND comp.sub_sector <> ''), '{}') AS sub_sectors,
        COALESCE(ARRAY_AGG(DISTINCT comp.state) FILTER (WHERE comp.state IS NOT NULL AND comp.state <> ''), '{}') AS states,
        COALESCE(ARRAY_AGG(DISTINCT mr.data_source) FILTER (WHERE mr.data_source IS NOT NULL AND mr.data_source <> ''), '{}') AS data_sources
      FROM master_records mr
      INNER JOIN companies comp ON comp.id = mr.company_id
      WHERE mr.deleted_at IS NULL
    `),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, fullName: true, designation: true },
      orderBy: { fullName: "asc" },
    }),
  ]);

  const rawKpi = kpiRows[0] ?? {
    total_data: 0,
    verified: 0,
    assigned: 0,
    ready_to_lead: 0,
    pushed_to_lead: 0,
    incomplete: 0,
  };

  const rawFilters = filterOptionsRows[0] ?? {
    sectors: [],
    sub_sectors: [],
    states: [],
    data_sources: [],
  };

  return {
    progress: {
      overallProject: {
        completed: rawKpi.pushed_to_lead,
        total: rawKpi.total_data,
        percentage: roundPct(rawKpi.pushed_to_lead, rawKpi.total_data),
        label: "Records moved into Lead/D1+ out of Total Data",
      },
      currentPhase: {
        completed: rawKpi.verified,
        total: rawKpi.total_data,
        percentage: roundPct(rawKpi.verified, rawKpi.total_data),
        label: "Verified records out of Total Data",
      },
    },
    kpis: {
      totalData: rawKpi.total_data,
      verified: rawKpi.verified,
      assigned: rawKpi.assigned,
      readyToLead: rawKpi.ready_to_lead,
      pushedToLead: rawKpi.pushed_to_lead,
      incomplete: rawKpi.incomplete,
    },
    filterOptions: {
      sectors: [...rawFilters.sectors].sort(),
      subSectors: [...rawFilters.sub_sectors].sort(),
      states: [...rawFilters.states].sort(),
      dataSources: [...rawFilters.data_sources].sort(),
      callers,
    },
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total: totalFiltered,
      totalPages: Math.max(1, Math.ceil(totalFiltered / query.pageSize)),
    },
    records: records.map((r) => ({
      id: r.id,
      recordCode: r.recordCode,
      companyId: r.companyId,
      companyName: r.company.name,
      sector: r.company.sector,
      subSector: r.company.subSector,
      city: r.company.city,
      state: r.company.state,
      address: r.company.address,
      website: r.company.website,
      contactId: r.primaryContactId,
      contactName: r.primaryContact?.fullName ?? null,
      designation: r.primaryContact?.designation ?? null,
      phone: r.primaryContact?.phone ?? null,
      normalizedPhone: r.primaryContact?.normalizedPhone ?? null,
      email: r.primaryContact?.email ?? null,
      dataSource: r.dataSource,
      verificationStatus: r.verificationStatus,
      verifiedAt: r.verifiedAt ? r.verifiedAt.toISOString() : null,
      currentStage: r.currentStage,
      pushedToLeadAt: r.pushedToLeadAt ? r.pushedToLeadAt.toISOString() : null,
      currentCallerId: r.currentCallerId,
      callerName: r.currentCaller?.fullName ?? null,
      callerDesignation: r.currentCaller?.designation ?? null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
  };
}

export async function createMasterRecord(
  auth: AuthenticatedContext,
  input: CreateMasterRecordInput,
  meta: RequestMeta,
) {
  const validation = validateLeadRow(input);
  if (!validation.valid) {
    throw new ValidationError("Lead validation failed", { errors: validation.errors });
  }

  const norm = validation.normalized;

  // Duplicate check across active master records by normalizedPhone or email
  const dupConditions: Prisma.MasterRecordWhereInput[] = [];
  if (norm.normalizedPhone) {
    dupConditions.push({ primaryContact: { normalizedPhone: norm.normalizedPhone } });
  }
  if (norm.email) {
    dupConditions.push({ primaryContact: { email: norm.email } });
  }

  if (dupConditions.length > 0) {
    const existing = await prisma.masterRecord.findFirst({
      where: {
        deletedAt: null,
        OR: dupConditions,
      },
      select: { id: true, recordCode: true, company: { select: { name: true } } },
    });

    if (existing) {
      throw new ConflictError(
        `Duplicate contact matches existing record ${existing.recordCode} (${existing.company.name})`,
        { existingRecordId: existing.id, existingRecordCode: existing.recordCode },
      );
    }
  }

  const resolvedStatus: VerificationStatus =
    input.verificationStatus ??
    (norm.normalizedPhone || norm.email ? "PENDING" : "INCOMPLETE");

  const created = await prisma.$transaction(async (tx) => {
    const company = await tx.company.create({
      data: {
        name: norm.companyName!,
        sector: norm.sector,
        subSector: norm.subSector,
        city: norm.city,
        state: norm.state,
        address: normalizeText(input.address),
        website: normalizeText(input.website),
      },
    });

    const contact = await tx.contact.create({
      data: {
        companyId: company.id,
        fullName: norm.contactName!,
        designation: norm.designation,
        phone: norm.phone,
        normalizedPhone: norm.normalizedPhone,
        email: norm.email,
        isPrimary: true,
      },
    });

    const record = await tx.masterRecord.create({
      data: {
        recordCode: generateRecordCode(),
        companyId: company.id,
        primaryContactId: contact.id,
        dataSource: norm.dataSource ?? "MANUAL",
        verificationStatus: resolvedStatus,
        verifiedById: resolvedStatus === "VERIFIED" ? auth.user.id : null,
        verifiedAt: resolvedStatus === "VERIFIED" ? new Date() : null,
      },
      include: {
        company: true,
        primaryContact: true,
        currentCaller: { select: { id: true, fullName: true, designation: true } },
      },
    });

    await recordAuditLog(tx, {
      actorId: auth.user.id,
      activeRoleId: auth.activeRole.id,
      entityType: "MasterRecord",
      entityId: record.id,
      action: "RECORD_CREATED",
      afterJson: {
        recordCode: record.recordCode,
        companyName: company.name,
        contactName: contact.fullName,
        verificationStatus: record.verificationStatus,
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return record;
  }, TX_OPTS);

  return created;
}

export async function updateMasterRecord(
  auth: AuthenticatedContext,
  recordId: string,
  input: UpdateMasterRecordInput,
  meta: RequestMeta,
) {
  const existing = await prisma.masterRecord.findFirst({
    where: { id: recordId, deletedAt: null },
    include: { company: true, primaryContact: true },
  });

  if (!existing) {
    throw new NotFoundError("Master record not found");
  }

  const nextPhone =
    input.phone !== undefined ? normalizeText(input.phone) : existing.primaryContact?.phone ?? null;
  const nextEmail =
    input.email !== undefined ? normalizeEmail(input.email) : existing.primaryContact?.email ?? null;

  if (nextPhone && !isValidPhone(nextPhone)) {
    throw new ValidationError("Phone must contain 10 to 15 digits");
  }
  if (nextEmail && !isValidEmail(nextEmail)) {
    throw new ValidationError("Email format is invalid");
  }

  const nextNormPhone = normalizePhone(nextPhone);
  if (!nextNormPhone && !nextEmail) {
    throw new ValidationError("At least a valid phone or email is required");
  }

  // Check duplicate excluding self
  const dupOr: Prisma.MasterRecordWhereInput[] = [];
  if (nextNormPhone) {
    dupOr.push({ primaryContact: { normalizedPhone: nextNormPhone } });
  }
  if (nextEmail) {
    dupOr.push({ primaryContact: { email: nextEmail } });
  }
  if (dupOr.length > 0) {
    const duplicate = await prisma.masterRecord.findFirst({
      where: {
        id: { not: recordId },
        deletedAt: null,
        OR: dupOr,
      },
      select: { id: true, recordCode: true },
    });
    if (duplicate) {
      throw new ConflictError(`Contact matches existing record ${duplicate.recordCode}`);
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: existing.companyId },
      data: {
        ...(input.companyName !== undefined ? { name: input.companyName.trim() } : {}),
        ...(input.sector !== undefined ? { sector: normalizeText(input.sector) } : {}),
        ...(input.subSector !== undefined ? { subSector: normalizeText(input.subSector) } : {}),
        ...(input.city !== undefined ? { city: normalizeText(input.city) } : {}),
        ...(input.state !== undefined ? { state: normalizeText(input.state) } : {}),
        ...(input.address !== undefined ? { address: normalizeText(input.address) } : {}),
        ...(input.website !== undefined ? { website: normalizeText(input.website) } : {}),
      },
    });

    if (existing.primaryContactId) {
      await tx.contact.update({
        where: { id: existing.primaryContactId },
        data: {
          ...(input.contactName !== undefined ? { fullName: input.contactName.trim() } : {}),
          ...(input.designation !== undefined ? { designation: normalizeText(input.designation) } : {}),
          ...(input.phone !== undefined ? { phone: nextPhone, normalizedPhone: nextNormPhone } : {}),
          ...(input.email !== undefined ? { email: nextEmail } : {}),
        },
      });
    }

    const record = await tx.masterRecord.update({
      where: { id: recordId },
      data: {
        ...(input.dataSource !== undefined ? { dataSource: normalizeText(input.dataSource) } : {}),
        ...(input.verificationStatus !== undefined
          ? {
              verificationStatus: input.verificationStatus,
              verifiedById: input.verificationStatus === "VERIFIED" ? auth.user.id : null,
              verifiedAt: input.verificationStatus === "VERIFIED" ? new Date() : null,
            }
          : {}),
      },
      include: {
        company: true,
        primaryContact: true,
        currentCaller: { select: { id: true, fullName: true, designation: true } },
      },
    });

    await recordAuditLog(tx, {
      actorId: auth.user.id,
      activeRoleId: auth.activeRole.id,
      entityType: "MasterRecord",
      entityId: recordId,
      action: "RECORD_UPDATED",
      beforeJson: {
        companyName: existing.company.name,
        contactName: existing.primaryContact?.fullName,
        verificationStatus: existing.verificationStatus,
      },
      afterJson: {
        companyName: record.company.name,
        contactName: record.primaryContact?.fullName,
        verificationStatus: record.verificationStatus,
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return record;
  }, TX_OPTS);

  return updated;
}

export async function verifyMasterRecords(
  auth: AuthenticatedContext,
  input: VerifyMasterRecordsInput,
  meta: RequestMeta,
) {
  const uniqueIds = [...new Set(input.recordIds)];
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const records = await tx.masterRecord.findMany({
      where: { id: { in: uniqueIds }, deletedAt: null },
      include: { primaryContact: true },
    });

    if (records.length === 0) {
      throw new NotFoundError("No active master records matched");
    }

    const updatedIds: string[] = [];
    const skipped: Array<{ id: string; recordCode: string; reason: string }> = [];

    for (const r of records) {
      const hasContact = Boolean(r.primaryContact?.normalizedPhone || r.primaryContact?.email);
      if (input.verificationStatus === "VERIFIED" && !hasContact) {
        skipped.push({
          id: r.id,
          recordCode: r.recordCode,
          reason: "Missing required phone or email",
        });
        continue;
      }

      await tx.masterRecord.update({
        where: { id: r.id },
        data: {
          verificationStatus: input.verificationStatus,
          verifiedById: input.verificationStatus === "VERIFIED" ? auth.user.id : null,
          verifiedAt: input.verificationStatus === "VERIFIED" ? now : null,
        },
      });

      await tx.activity.create({
        data: {
          recordId: r.id,
          actorId: auth.user.id,
          activeRoleId: auth.activeRole.id,
          stage: r.currentStage,
          activityType: "VERIFICATION",
          outcome: input.verificationStatus,
        },
      });

      updatedIds.push(r.id);
    }

    if (updatedIds.length > 0) {
      await recordAuditLog(tx, {
        actorId: auth.user.id,
        activeRoleId: auth.activeRole.id,
        entityType: "MasterRecord",
        entityId: updatedIds.join(","),
        action: "RECORDS_VERIFICATION_UPDATED",
        afterJson: {
          verificationStatus: input.verificationStatus,
          count: updatedIds.length,
          recordIds: updatedIds,
        },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
      });
    }

    return {
      updatedCount: updatedIds.length,
      updatedIds,
      skipped,
    };
  }, TX_OPTS);
}

export async function assignCallerToRecords(
  auth: AuthenticatedContext,
  input: AssignCallerInput,
  meta: RequestMeta,
) {
  const uniqueIds = [...new Set(input.recordIds)];
  const caller = await prisma.user.findFirst({
    where: { id: input.callerId, isActive: true },
    select: { id: true, fullName: true },
  });

  if (!caller) {
    throw new BadRequestError("Selected caller does not exist or is inactive");
  }

  return prisma.$transaction(async (tx) => {
    const records = await tx.masterRecord.findMany({
      where: { id: { in: uniqueIds }, deletedAt: null },
      select: {
        id: true,
        recordCode: true,
        currentStage: true,
        currentCallerId: true,
        activeAssignmentId: true,
      },
    });

    if (records.length === 0) {
      throw new NotFoundError("No active master records found to assign");
    }

    const now = new Date();
    let assignedCount = 0;
    let skippedSameCaller = 0;

    for (const rec of records) {
      if (rec.currentCallerId === caller.id && rec.activeAssignmentId) {
        skippedSameCaller += 1;
        continue;
      }

      if (rec.activeAssignmentId) {
        await tx.callerAssignment.update({
          where: { id: rec.activeAssignmentId },
          data: { isActive: false, unassignedAt: now },
        });
      }

      const newAssignment = await tx.callerAssignment.create({
        data: {
          recordId: rec.id,
          callerId: caller.id,
          assignedById: auth.user.id,
          isActive: true,
          assignedAt: now,
          reason: normalizeText(input.reason) ?? "Master Data assignment",
        },
      });

      await tx.masterRecord.update({
        where: { id: rec.id },
        data: {
          activeAssignmentId: newAssignment.id,
          currentCallerId: caller.id,
        },
      });

      await tx.activity.create({
        data: {
          recordId: rec.id,
          actorId: auth.user.id,
          activeRoleId: auth.activeRole.id,
          stage: rec.currentStage,
          activityType: "ASSIGNMENT",
          outcome: `Assigned to ${caller.fullName}`,
          notes: normalizeText(input.reason),
        },
      });

      assignedCount += 1;
    }

    await recordAuditLog(tx, {
      actorId: auth.user.id,
      activeRoleId: auth.activeRole.id,
      entityType: "CallerAssignment",
      entityId: caller.id,
      action: "RECORDS_ASSIGNED",
      afterJson: {
        callerId: caller.id,
        callerName: caller.fullName,
        assignedCount,
        skippedSameCaller,
        recordIds: uniqueIds,
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return {
      callerId: caller.id,
      callerName: caller.fullName,
      assignedCount,
      skippedSameCaller,
    };
  }, TX_OPTS);
}

export async function pushRecordsToLead(
  auth: AuthenticatedContext,
  input: PushToLeadInput,
  meta: RequestMeta,
) {
  const uniqueIds = [...new Set(input.recordIds)];
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const records = await tx.masterRecord.findMany({
      where: { id: { in: uniqueIds }, deletedAt: null },
      include: { primaryContact: true, d1Detail: true },
    });

    if (records.length === 0) {
      throw new NotFoundError("No active master records found");
    }

    const pushedIds: string[] = [];
    const skipped: Array<{ id: string; recordCode: string; reason: string }> = [];

    for (const rec of records) {
      if (rec.currentStage !== "MASTER") {
        skipped.push({
          id: rec.id,
          recordCode: rec.recordCode,
          reason: `Already in stage ${rec.currentStage}`,
        });
        continue;
      }

      const hasContact = Boolean(
        rec.primaryContact?.normalizedPhone || rec.primaryContact?.email,
      );
      if (!hasContact || rec.verificationStatus === "INCOMPLETE" || rec.verificationStatus === "INVALID") {
        skipped.push({
          id: rec.id,
          recordCode: rec.recordCode,
          reason: "Record is incomplete/invalid or missing phone/email",
        });
        continue;
      }

      if (rec.verificationStatus !== "VERIFIED") {
        skipped.push({
          id: rec.id,
          recordCode: rec.recordCode,
          reason: "Record must be VERIFIED before pushing to Lead/D1",
        });
        continue;
      }

      await tx.masterRecord.update({
        where: { id: rec.id },
        data: {
          currentStage: "D1",
          pushedToLeadAt: now,
        },
      });

      await tx.stageTransition.create({
        data: {
          recordId: rec.id,
          fromStage: "MASTER",
          toStage: "D1",
          movedById: auth.user.id,
          reason: normalizeText(input.reason) ?? "Pushed from Master Data to Lead/D1",
          eligibilitySnapshotJson: {
            verificationStatus: rec.verificationStatus,
            currentCallerId: rec.currentCallerId,
            hasPhone: Boolean(rec.primaryContact?.normalizedPhone),
            hasEmail: Boolean(rec.primaryContact?.email),
          },
          transitionedAt: now,
        },
      });

      if (!rec.d1Detail) {
        await tx.leadD1Detail.create({
          data: {
            recordId: rec.id,
            callStatus: "NOT_CALLED",
          },
        });
      }

      await tx.activity.create({
        data: {
          recordId: rec.id,
          actorId: auth.user.id,
          activeRoleId: auth.activeRole.id,
          stage: "D1",
          activityType: "STAGE_CHANGE",
          outcome: "MASTER -> D1",
          notes: normalizeText(input.reason),
        },
      });

      pushedIds.push(rec.id);
    }

    if (pushedIds.length > 0) {
      await recordAuditLog(tx, {
        actorId: auth.user.id,
        activeRoleId: auth.activeRole.id,
        entityType: "MasterRecord",
        entityId: pushedIds.join(","),
        action: "PUSHED_TO_LEAD_D1",
        afterJson: {
          pushedCount: pushedIds.length,
          pushedIds,
          skippedCount: skipped.length,
        },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
      });
    }

    return {
      pushedCount: pushedIds.length,
      pushedIds,
      skipped,
    };
  }, TX_OPTS);
}

export async function softDeleteMasterRecords(
  auth: AuthenticatedContext,
  input: DeleteMasterRecordsInput,
  meta: RequestMeta,
) {
  const uniqueIds = [...new Set(input.recordIds)];
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const records = await tx.masterRecord.findMany({
      where: { id: { in: uniqueIds }, deletedAt: null },
      select: {
        id: true,
        recordCode: true,
        currentStage: true,
        activeAssignmentId: true,
        currentCallerId: true,
      },
    });

    if (records.length === 0) {
      throw new NotFoundError("No active master records found to delete");
    }

    const deletedIds: string[] = [];

    for (const rec of records) {
      if (rec.activeAssignmentId) {
        await tx.masterRecord.update({
          where: { id: rec.id },
          data: { activeAssignmentId: null, currentCallerId: null },
        });
        await tx.callerAssignment.update({
          where: { id: rec.activeAssignmentId },
          data: { isActive: false, unassignedAt: now, reason: "Record soft-deleted" },
        });
      }

      await tx.masterRecord.update({
        where: { id: rec.id },
        data: { deletedAt: now },
      });

      deletedIds.push(rec.id);
    }

    await recordAuditLog(tx, {
      actorId: auth.user.id,
      activeRoleId: auth.activeRole.id,
      entityType: "MasterRecord",
      entityId: deletedIds.join(","),
      action: "RECORDS_SOFT_DELETED",
      beforeJson: {
        recordCodes: records.map((r) => r.recordCode),
      },
      afterJson: {
        deletedCount: deletedIds.length,
        reason: normalizeText(input.reason),
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return {
      deletedCount: deletedIds.length,
      deletedIds,
    };
  }, TX_OPTS);
}
