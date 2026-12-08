import type { Prisma } from "@prisma/client";
import { getEnv } from "../../../config/env.js";
import { prisma } from "../../../config/prisma.js";
import { BadRequestError, NotFoundError } from "../../../utils/errors.js";
import { recordHrActivityAndAudit } from "../../../utils/hrAudit.js";
import {
  decodeBase64Upload,
  deletePrivateObject,
  getPrivateStorageStatus,
  readPrivateObject,
  savePrivateObject,
} from "../../../utils/objectStorage.js";
import type {
  UpdateHrExecutivePermissionsInput,
  UpdateHrSettingsInput,
  UpdatePptCriteriaInput,
  UploadCompanyLogoInput,
} from "./hrSettings.validator.js";

export interface HrRequestActor {
  actorId: string;
  activeRoleId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

const DEFAULT_ID_CARD_CONFIG = {
  idPrefix: "AIM-EMP",
  primaryColor: "#0B1F3A",
  accentColor: "#0D9488",
  autoGenerateOnActivation: true,
  requireOfferApproval: true,
  defaultNoticePeriodDays: 30,
  defaultProbationMonths: 3,
  emergencyContactPhone: "+91-22-4000-0000",
  footerNote: "Authorized FundsRoom / AIM Employee ID — Valid while active.",
};

const DEFAULT_ONBOARDING_CHECKLIST = [
  { code: "DOC_PAN", title: "Verify PAN Card", category: "DOCUMENTS", isRequired: true, dueOffsetDays: 1 },
  { code: "DOC_AADHAAR", title: "Verify Aadhaar / Govt ID", category: "DOCUMENTS", isRequired: true, dueOffsetDays: 1 },
  { code: "DOC_BANK", title: "Verify Bank & Cancelled Cheque", category: "PAYROLL", isRequired: true, dueOffsetDays: 2 },
  { code: "IT_EMAIL", title: "Provision Corporate Email & Workspace", category: "IT", isRequired: true, dueOffsetDays: 1 },
  { code: "HR_INDUCTION", title: "Complete HR Induction & Policy Sign-off", category: "TRAINING", isRequired: true, dueOffsetDays: 3 },
];

async function ensureDefaultCompanySetting() {
  const existing = await prisma.hrCompanySetting.findUnique({
    where: { id: "default" },
    include: {
      updatedBy: {
        select: { id: true, fullName: true, email: true },
      },
    },
  });

  if (existing) return existing;

  return prisma.hrCompanySetting.create({
    data: {
      id: "default",
      companyName: "FundsRoom / AIM Operations",
      companyAddress: "Mumbai, Maharashtra, India",
      contactEmail: "hr@fundsroom.in",
      contactPhone: "+91-22-4000-0000",
      website: "https://fundsroom.in",
      idCardConfigJson: DEFAULT_ID_CARD_CONFIG as Prisma.InputJsonValue,
      onboardingChecklistJson: DEFAULT_ONBOARDING_CHECKLIST as Prisma.InputJsonValue,
    },
    include: {
      updatedBy: {
        select: { id: true, fullName: true, email: true },
      },
    },
  });
}

export async function getHrSettingsBundle() {
  const env = getEnv();

  const [companySetting, criteria, hrExecutiveRole, hrPermissions, recentLogs] = await Promise.all([
    ensureDefaultCompanySetting(),
    prisma.pptCriterion.findMany({
      orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
    }),
    prisma.role.findUnique({
      where: { code: "HR_EXECUTIVE" },
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
    }),
    prisma.permission.findMany({
      where: {
        resource: { startsWith: "hr:" },
      },
      orderBy: { code: "asc" },
    }),
    prisma.hRActivityLog.findMany({
      where: {
        entityType: { in: ["HrCompanySetting", "PptCriterion", "Role"] },
      },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: {
        actor: {
          select: { id: true, fullName: true, email: true },
        },
        activeRole: {
          select: { id: true, code: true, name: true },
        },
      },
    }),
  ]);

  const activeWeightSum = criteria
    .filter((c) => c.isActive)
    .reduce((sum, item) => sum + item.weightPercent, 0);

  return {
    company: {
      id: companySetting.id,
      companyName: companySetting.companyName,
      companyAddress: companySetting.companyAddress,
      contactEmail: companySetting.contactEmail,
      contactPhone: companySetting.contactPhone,
      website: companySetting.website,
      hasLogo: Boolean(companySetting.logoStorageKey),
      logoMimeType: companySetting.logoMimeType,
      logoUrl: companySetting.logoStorageKey ? "/api/v1/hr/settings/logo" : null,
      idCardConfig: companySetting.idCardConfigJson,
      onboardingChecklist: companySetting.onboardingChecklistJson,
      updatedAt: companySetting.updatedAt,
      updatedBy: companySetting.updatedBy,
    },
    pptCriteria: {
      items: criteria,
      activeWeightSum,
    },
    hrExecutiveRole: hrExecutiveRole
      ? {
          id: hrExecutiveRole.id,
          code: hrExecutiveRole.code,
          name: hrExecutiveRole.name,
          description: hrExecutiveRole.description,
          assignedPermissionCodes: hrExecutiveRole.rolePermissions
            .map((rp) => rp.permission.code)
            .sort(),
          availableHrPermissions: hrPermissions.map((p) => ({
            code: p.code,
            resource: p.resource,
            action: p.action,
            description: p.description,
          })),
        }
      : null,
    integrations: {
      storage: getPrivateStorageStatus(),
      googleOAuth: {
        configured: Boolean(
          env.GOOGLE_OAUTH_CLIENT_ID &&
            env.GOOGLE_OAUTH_CLIENT_SECRET &&
            env.GOOGLE_OAUTH_REDIRECT_URI,
        ),
        redirectUri: env.GOOGLE_OAUTH_REDIRECT_URI ?? null,
      },
      tokenEncryption: {
        configured: Boolean(env.HR_TOKEN_ENCRYPTION_KEY),
        mode: env.HR_TOKEN_ENCRYPTION_KEY ? "dedicated-key" : "hkdf-session-derived",
      },
    },
    recentAuditLogs: recentLogs.map((log) => {
      const meta =
        log.metadataJson && typeof log.metadataJson === "object" && !Array.isArray(log.metadataJson)
          ? (log.metadataJson as Record<string, unknown>)
          : {};
      return {
        id: log.id,
        module: typeof meta.module === "string" ? meta.module : "SETTINGS",
        entityType: log.entityType,
        entityId: log.entityId,
        action: log.action,
        summary: typeof meta.summary === "string" ? meta.summary : log.action,
        createdAt: log.createdAt,
        actor: log.actor,
        activeRole: log.activeRole,
      };
    }),
  };
}

export async function updateHrSettings(
  input: UpdateHrSettingsInput,
  actor: HrRequestActor,
) {
  const before = await ensureDefaultCompanySetting();

  await prisma.$transaction(
    async (tx) => {
      const updated = await tx.hrCompanySetting.update({
        where: { id: "default" },
        data: {
          companyName: input.companyName,
          companyAddress: input.companyAddress,
          contactEmail: input.contactEmail,
          contactPhone: input.contactPhone,
          website: input.website,
          idCardConfigJson: input.idCardConfig as Prisma.InputJsonValue,
          onboardingChecklistJson: input.onboardingChecklist as Prisma.InputJsonValue,
          updatedById: actor.actorId,
        },
      });

      await recordHrActivityAndAudit(tx, {
        actorId: actor.actorId,
        activeRoleId: actor.activeRoleId,
        module: "SETTINGS",
        entityType: "HrCompanySetting",
        entityId: updated.id,
        action: "HR_SETTINGS_UPDATED",
        summary: `Updated HR company branding and onboarding defaults (${updated.companyName})`,
        beforeJson: {
          companyName: before.companyName,
          companyAddress: before.companyAddress,
          contactEmail: before.contactEmail,
          contactPhone: before.contactPhone,
          website: before.website,
          idCardConfigJson: before.idCardConfigJson,
          onboardingChecklistJson: before.onboardingChecklistJson,
        } as Prisma.InputJsonValue,
        afterJson: {
          companyName: updated.companyName,
          companyAddress: updated.companyAddress,
          contactEmail: updated.contactEmail,
          contactPhone: updated.contactPhone,
          website: updated.website,
          idCardConfigJson: updated.idCardConfigJson,
          onboardingChecklistJson: updated.onboardingChecklistJson,
        } as Prisma.InputJsonValue,
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      });
    },
    { maxWait: 10_000, timeout: 20_000 },
  );

  return getHrSettingsBundle();
}

export async function uploadHrCompanyLogo(
  input: UploadCompanyLogoInput,
  actor: HrRequestActor,
) {
  const before = await ensureDefaultCompanySetting();
  const { buffer } = decodeBase64Upload(input.fileBase64, input.mimeType);

  const stored = await savePrivateObject({
    scope: "hr-branding",
    originalFilename: input.fileName,
    mimeType: input.mimeType,
    buffer,
    allowedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
    maxBytes: 2 * 1024 * 1024,
  });

  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.hrCompanySetting.update({
          where: { id: "default" },
          data: {
            logoStorageKey: stored.storageKey,
            logoMimeType: stored.mimeType,
            updatedById: actor.actorId,
          },
        });

        await recordHrActivityAndAudit(tx, {
          actorId: actor.actorId,
          activeRoleId: actor.activeRoleId,
          module: "SETTINGS",
          entityType: "HrCompanySetting",
          entityId: "default",
          action: "HR_COMPANY_LOGO_UPDATED",
          summary: `Uploaded private HR company logo (${stored.mimeType}, ${stored.fileSizeBytes} bytes)`,
          beforeJson: {
            logoStorageKey: before.logoStorageKey,
            logoMimeType: before.logoMimeType,
          } as Prisma.InputJsonValue,
          afterJson: {
            logoStorageKey: stored.storageKey,
            logoMimeType: stored.mimeType,
            checksumSha256: stored.checksumSha256,
          } as Prisma.InputJsonValue,
          ipAddress: actor.ipAddress,
          userAgent: actor.userAgent,
          requestId: actor.requestId,
        });
      },
      { maxWait: 10_000, timeout: 20_000 },
    );
  } catch (err) {
    await deletePrivateObject(stored.storageKey).catch(() => undefined);
    throw err;
  }

  if (before.logoStorageKey && before.logoStorageKey !== stored.storageKey) {
    await deletePrivateObject(before.logoStorageKey).catch(() => undefined);
  }

  return getHrSettingsBundle();
}

export async function deleteHrCompanyLogo(actor: HrRequestActor) {
  const before = await ensureDefaultCompanySetting();
  if (!before.logoStorageKey) {
    return getHrSettingsBundle();
  }

  await prisma.$transaction(
    async (tx) => {
      await tx.hrCompanySetting.update({
        where: { id: "default" },
        data: {
          logoStorageKey: null,
          logoMimeType: null,
          updatedById: actor.actorId,
        },
      });

      await recordHrActivityAndAudit(tx, {
        actorId: actor.actorId,
        activeRoleId: actor.activeRoleId,
        module: "SETTINGS",
        entityType: "HrCompanySetting",
        entityId: "default",
        action: "HR_COMPANY_LOGO_REMOVED",
        summary: "Removed HR company logo from branding settings",
        beforeJson: {
          logoStorageKey: before.logoStorageKey,
          logoMimeType: before.logoMimeType,
        } as Prisma.InputJsonValue,
        afterJson: {
          logoStorageKey: null,
          logoMimeType: null,
        } as Prisma.InputJsonValue,
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      });
    },
    { maxWait: 10_000, timeout: 20_000 },
  );

  await deletePrivateObject(before.logoStorageKey).catch(() => undefined);
  return getHrSettingsBundle();
}

export async function getHrCompanyLogoBytes() {
  const setting = await ensureDefaultCompanySetting();
  if (!setting.logoStorageKey || !setting.logoMimeType) {
    throw new NotFoundError("No company logo has been uploaded yet");
  }

  const buffer = await readPrivateObject(setting.logoStorageKey);
  return {
    buffer,
    mimeType: setting.logoMimeType,
  };
}

export async function updatePptCriteria(
  input: UpdatePptCriteriaInput,
  actor: HrRequestActor,
) {
  const activeWeightSum = input.criteria
    .filter((c) => c.isActive)
    .reduce((sum, c) => sum + c.weightPercent, 0);

  if (activeWeightSum !== 100) {
    throw new BadRequestError(
      `Active PPT criteria weights must sum to 100% (received ${activeWeightSum}%)`,
    );
  }

  await prisma.$transaction(
    async (tx) => {
      const before = await tx.pptCriterion.findMany({
        orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
      });

      const incomingCodes = input.criteria.map((c) => c.code);
      await tx.pptCriterion.deleteMany({
        where: {
          code: { notIn: incomingCodes },
        },
      });

      for (const criterion of input.criteria) {
        await tx.pptCriterion.upsert({
          where: { code: criterion.code },
          update: {
            label: criterion.label,
            description: criterion.description ?? null,
            weightPercent: criterion.weightPercent,
            maxScore: criterion.maxScore,
            isActive: criterion.isActive,
            sortOrder: criterion.sortOrder,
          },
          create: {
            code: criterion.code,
            label: criterion.label,
            description: criterion.description ?? null,
            weightPercent: criterion.weightPercent,
            maxScore: criterion.maxScore,
            isActive: criterion.isActive,
            sortOrder: criterion.sortOrder,
          },
        });
      }

      const after = await tx.pptCriterion.findMany({
        orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
      });

      await recordHrActivityAndAudit(tx, {
        actorId: actor.actorId,
        activeRoleId: actor.activeRoleId,
        module: "SETTINGS",
        entityType: "PptCriterion",
        entityId: "default",
        action: "HR_PPT_CRITERIA_UPDATED",
        summary: `Updated PPT evaluation rubric (${after.filter((c) => c.isActive).length} active criteria totaling 100%)`,
        beforeJson: before.map((c) => ({
          code: c.code,
          label: c.label,
          weightPercent: c.weightPercent,
          maxScore: c.maxScore,
          isActive: c.isActive,
        })) as Prisma.InputJsonValue,
        afterJson: after.map((c) => ({
          code: c.code,
          label: c.label,
          weightPercent: c.weightPercent,
          maxScore: c.maxScore,
          isActive: c.isActive,
        })) as Prisma.InputJsonValue,
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      });
    },
    { maxWait: 10_000, timeout: 20_000 },
  );

  return getHrSettingsBundle();
}

export async function updateHrExecutivePermissions(
  input: UpdateHrExecutivePermissionsInput,
  actor: HrRequestActor,
) {
  const role = await prisma.role.findUnique({
    where: { code: "HR_EXECUTIVE" },
    include: {
      rolePermissions: {
        include: { permission: true },
      },
    },
  });

  if (!role) {
    throw new NotFoundError("HR_EXECUTIVE role was not found");
  }

  const allPermissions = await prisma.permission.findMany({
    where: {
      code: { in: input.permissionCodes },
    },
  });

  const foundByCode = new Map(allPermissions.map((p) => [p.code, p]));
  const missingCodes = input.permissionCodes.filter((code) => !foundByCode.has(code));
  if (missingCodes.length > 0) {
    throw new BadRequestError(`Unknown permission code(s): ${missingCodes.join(", ")}`);
  }

  const nonHrPermissions = allPermissions.filter((p) => !p.resource.startsWith("hr:"));
  if (nonHrPermissions.length > 0) {
    throw new BadRequestError(
      `HR_EXECUTIVE can only receive hr:* permissions. Disallowed: ${nonHrPermissions.map((p) => p.code).join(", ")}`,
    );
  }

  const beforeCodes = role.rolePermissions.map((rp) => rp.permission.code).sort();
  const afterCodes = [...input.permissionCodes].sort();

  await prisma.$transaction(
    async (tx) => {
      await tx.rolePermission.deleteMany({
        where: { roleId: role.id },
      });

      if (allPermissions.length > 0) {
        await tx.rolePermission.createMany({
          data: allPermissions.map((perm) => ({
            roleId: role.id,
            permissionId: perm.id,
          })),
        });
      }

      await recordHrActivityAndAudit(tx, {
        actorId: actor.actorId,
        activeRoleId: actor.activeRoleId,
        module: "RBAC",
        entityType: "Role",
        entityId: role.id,
        action: "HR_EXECUTIVE_PERMISSIONS_UPDATED",
        summary: `Updated HR_EXECUTIVE permissions (${afterCodes.length} granted)`,
        beforeJson: { permissionCodes: beforeCodes } as Prisma.InputJsonValue,
        afterJson: { permissionCodes: afterCodes } as Prisma.InputJsonValue,
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        requestId: actor.requestId,
      });
    },
    { maxWait: 10_000, timeout: 20_000 },
  );

  return getHrSettingsBundle();
}
