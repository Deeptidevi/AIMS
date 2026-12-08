import { z } from "zod";

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a 6-digit hex code like #0B1F3A");

export const onboardingChecklistItemSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Z0-9_]+$/, "Checklist code must be uppercase letters, numbers, or underscores"),
  title: z.string().trim().min(2).max(160),
  category: z.enum(["DOCUMENTS", "PAYROLL", "IT", "TRAINING", "COMPLIANCE"]),
  isRequired: z.boolean(),
  dueOffsetDays: z.coerce.number().int().min(0).max(90),
});

export const idCardConfigSchema = z.object({
  idPrefix: z
    .string()
    .trim()
    .min(2)
    .max(16)
    .regex(/^[A-Z0-9-]+$/, "ID prefix must contain uppercase letters, numbers, or hyphens"),
  primaryColor: hexColorSchema,
  accentColor: hexColorSchema,
  autoGenerateOnActivation: z.boolean(),
  requireOfferApproval: z.boolean(),
  defaultNoticePeriodDays: z.coerce.number().int().min(0).max(180),
  defaultProbationMonths: z.coerce.number().int().min(0).max(24),
  emergencyContactPhone: z.string().trim().min(5).max(30),
  footerNote: z.string().trim().min(3).max(240),
});

export const updateHrSettingsSchema = z
  .object({
    companyName: z.string().trim().min(2).max(150),
    companyAddress: z.string().trim().min(5).max(500),
    contactEmail: z.string().trim().email().max(150),
    contactPhone: z.string().trim().min(5).max(30),
    website: z
      .union([z.string().trim().url().max(255), z.literal(""), z.null()])
      .optional()
      .transform((val) => (!val ? null : val)),
    idCardConfig: idCardConfigSchema,
    onboardingChecklist: z
      .array(onboardingChecklistItemSchema)
      .min(1, "At least one onboarding checklist item is required")
      .max(25),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    data.onboardingChecklist.forEach((item, index) => {
      if (seen.has(item.code)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["onboardingChecklist", index, "code"],
          message: `Duplicate onboarding checklist code: ${item.code}`,
        });
      }
      seen.add(item.code);
    });
  });

export const uploadCompanyLogoSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp"]),
  fileBase64: z.string().min(16).max(4_000_000),
});

export const pptCriterionInputSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(
      z
        .string()
        .min(2)
        .max(40)
        .regex(/^[A-Z0-9_]+$/, "Criterion code must use A-Z, 0-9, or underscores"),
    ),
  label: z.string().trim().min(2).max(120),
  description: z
    .union([z.string().trim().max(400), z.literal(""), z.null()])
    .optional()
    .transform((v) => (!v ? null : v)),
  weightPercent: z.coerce.number().int().min(0).max(100),
  maxScore: z.coerce.number().int().min(1).max(100),
  isActive: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(100),
});

export const updatePptCriteriaSchema = z
  .object({
    criteria: z.array(pptCriterionInputSchema).min(1).max(20),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    let activeWeightSum = 0;
    let activeCount = 0;

    data.criteria.forEach((item, index) => {
      if (seen.has(item.code)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["criteria", index, "code"],
          message: `Duplicate PPT criterion code: ${item.code}`,
        });
      }
      seen.add(item.code);

      if (item.isActive) {
        activeCount += 1;
        activeWeightSum += item.weightPercent;
      }
    });

    if (activeCount === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["criteria"],
        message: "At least one active PPT evaluation criterion is required",
      });
    } else if (activeWeightSum !== 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["criteria"],
        message: `Active PPT criteria weightings must total 100% (currently ${activeWeightSum}%)`,
      });
    }
  });

export const updateHrExecutivePermissionsSchema = z.object({
  permissionCodes: z
    .array(z.string().trim().min(3).max(80))
    .max(30)
    .transform((codes) => Array.from(new Set(codes))),
});

export type UpdateHrSettingsInput = z.infer<typeof updateHrSettingsSchema>;
export type UploadCompanyLogoInput = z.infer<typeof uploadCompanyLogoSchema>;
export type UpdatePptCriteriaInput = z.infer<typeof updatePptCriteriaSchema>;
export type UpdateHrExecutivePermissionsInput = z.infer<typeof updateHrExecutivePermissionsSchema>;
