import { z } from "zod";

export const verificationStatusEnum = z.enum([
  "PENDING",
  "VERIFIED",
  "INCOMPLETE",
  "INVALID",
]);

export const masterDataListQuerySchema = z.object({
  search: z.string().trim().optional(),
  sector: z.string().trim().optional(),
  subSector: z.string().trim().optional(),
  state: z.string().trim().optional(),
  dataSource: z.string().trim().optional(),
  callerId: z.string().trim().optional(),
  verificationStatus: verificationStatusEnum.optional(),
  stage: z.enum(["MASTER", "D1", "C1", "C2", "C3", "C4"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  sortBy: z
    .enum([
      "createdAt",
      "recordCode",
      "companyName",
      "contactName",
      "sector",
      "state",
      "verificationStatus",
      "currentStage",
    ])
    .default("createdAt"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
});

export const createMasterRecordSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required").max(200),
  contactName: z.string().trim().min(1, "Contact person is required").max(150),
  designation: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().max(200).optional().nullable(),
  sector: z.string().trim().max(120).optional().nullable(),
  subSector: z.string().trim().max(120).optional().nullable(),
  city: z.string().trim().max(120).optional().nullable(),
  state: z.string().trim().max(120).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  website: z.string().trim().max(200).optional().nullable(),
  dataSource: z.string().trim().max(120).optional().nullable(),
  verificationStatus: verificationStatusEnum.optional(),
});

export const updateMasterRecordSchema = createMasterRecordSchema.partial();

export const verifyMasterRecordsSchema = z.object({
  recordIds: z.array(z.string().trim().min(1)).min(1, "Select at least one record").max(200),
  verificationStatus: verificationStatusEnum,
});

export const assignCallerSchema = z.object({
  recordIds: z.array(z.string().trim().min(1)).min(1, "Select at least one record").max(200),
  callerId: z.string().trim().min(1, "Caller selection is required"),
  reason: z.string().trim().max(300).optional(),
});

export const pushToLeadSchema = z.object({
  recordIds: z.array(z.string().trim().min(1)).min(1, "Select at least one record").max(200),
  reason: z.string().trim().max(300).optional(),
});

export const deleteMasterRecordsSchema = z.object({
  recordIds: z.array(z.string().trim().min(1)).min(1, "Select at least one record").max(200),
  confirmed: z.literal(true, {
    errorMap: () => ({ message: "Explicit confirmation is required to delete records" }),
  }),
  reason: z.string().trim().max(300).optional(),
});

export const recordIdParamsSchema = z.object({
  id: z.string().trim().min(1),
});

export type MasterDataListQuery = z.infer<typeof masterDataListQuerySchema>;
export type CreateMasterRecordInput = z.infer<typeof createMasterRecordSchema>;
export type UpdateMasterRecordInput = z.infer<typeof updateMasterRecordSchema>;
export type VerifyMasterRecordsInput = z.infer<typeof verifyMasterRecordsSchema>;
export type AssignCallerInput = z.infer<typeof assignCallerSchema>;
export type PushToLeadInput = z.infer<typeof pushToLeadSchema>;
export type DeleteMasterRecordsInput = z.infer<typeof deleteMasterRecordsSchema>;
