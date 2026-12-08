import { z } from "zod";

export const importSourceEnum = z.enum(["EXCEL", "CSV", "PASTE"]);

export const columnMappingSchema = z
  .object({
    companyName: z.string().optional(),
    contactName: z.string().optional(),
    designation: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().optional(),
    sector: z.string().optional(),
    subSector: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    dataSource: z.string().optional(),
  })
  .optional();

export const previewHeadersSchema = z.object({
  sourceType: importSourceEnum,
  fileName: z.string().trim().max(255).optional(),
  fileBase64: z.string().optional(),
  rawText: z.string().optional(),
});

export const stageImportSchema = z.object({
  sourceType: importSourceEnum,
  fileName: z.string().trim().max(255).optional(),
  fileBase64: z.string().optional(),
  rawText: z.string().optional(),
  columnMapping: columnMappingSchema,
  rows: z.array(z.record(z.unknown())).optional(),
});

export const updateStagingRowSchema = z.object({
  companyName: z.string().trim().max(200).optional().nullable(),
  contactName: z.string().trim().max(150).optional().nullable(),
  designation: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  email: z.string().trim().max(200).optional().nullable(),
  sector: z.string().trim().max(120).optional().nullable(),
  subSector: z.string().trim().max(120).optional().nullable(),
  city: z.string().trim().max(120).optional().nullable(),
  state: z.string().trim().max(120).optional().nullable(),
  dataSource: z.string().trim().max(120).optional().nullable(),
});

export const commitBatchSchema = z.object({
  markVerified: z.boolean().optional().default(false),
});

export const batchIdParamsSchema = z.object({
  batchId: z.string().trim().min(1),
});

export const stagingRowParamsSchema = z.object({
  batchId: z.string().trim().min(1),
  rowId: z.string().trim().min(1),
});

export type ColumnMapping = NonNullable<z.infer<typeof columnMappingSchema>>;
export type PreviewHeadersInput = z.infer<typeof previewHeadersSchema>;
export type StageImportInput = z.infer<typeof stageImportSchema>;
export type UpdateStagingRowInput = z.infer<typeof updateStagingRowSchema>;
export type CommitBatchInput = z.infer<typeof commitBatchSchema>;
