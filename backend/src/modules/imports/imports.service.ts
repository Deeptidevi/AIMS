import crypto from "node:crypto";
import { Prisma, type ImportRowStatus } from "@prisma/client";
import ExcelJS from "exceljs";
import Papa from "papaparse";
import { prisma } from "../../config/prisma.js";
import type { AuthenticatedContext } from "../../types/auth.js";
import { recordAuditLog } from "../../utils/audit.js";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../utils/errors.js";
import {
  generateRecordCode,
  type RecordRowInput,
  validateLeadRow,
} from "../../utils/recordValidation.js";
import type { RequestMeta } from "../master-data/masterData.service.js";
import type {
  ColumnMapping,
  CommitBatchInput,
  PreviewHeadersInput,
  StageImportInput,
  UpdateStagingRowInput,
} from "./imports.validator.js";

const TX_OPTS = { maxWait: 10_000, timeout: 30_000 };

const HEADER_ALIASES: Record<keyof ColumnMapping, string[]> = {
  companyName: ["company", "company name", "company_name", "organization", "firm"],
  contactName: ["contact", "contact person", "contact name", "contact_name", "name", "full name"],
  designation: ["designation", "role", "title", "job title"],
  phone: ["phone", "mobile", "mobile no", "phone number", "contact number", "tel"],
  email: ["email", "email address", "e-mail", "mail"],
  sector: ["sector", "industry"],
  subSector: ["sub-sector", "sub sector", "subsector", "sub_sector"],
  city: ["city", "location"],
  state: ["state", "region", "province"],
  dataSource: ["data source", "source", "data_source", "lead source"],
};

function cleanCellValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? "" : val.toISOString().slice(0, 10);
  }
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if ("error" in obj) return "";
    if ("result" in obj && obj.result !== undefined) {
      return cleanCellValue(obj.result);
    }
    if ("richText" in obj && Array.isArray(obj.richText)) {
      return obj.richText
        .map((part) => (typeof part === "object" && part && "text" in part ? String((part as { text: unknown }).text ?? "") : ""))
        .join("")
        .trim();
    }
    if ("text" in obj) {
      return cleanCellValue(obj.text);
    }
    if ("hyperlink" in obj) {
      return String(obj.hyperlink ?? "").trim();
    }
  }
  return String(val).trim();
}

async function parseTabularInput(input: {
  sourceType: "EXCEL" | "CSV" | "PASTE";
  fileBase64?: string;
  rawText?: string;
  rows?: Array<Record<string, unknown>>;
}): Promise<{ headers: string[]; rows: Array<Record<string, string>>; hashSource: string }> {
  if (input.rows && input.rows.length > 0) {
    const normalizedRows = input.rows.map((r) => {
      const obj: Record<string, string> = {};
      for (const [k, v] of Object.entries(r)) {
        obj[k] = cleanCellValue(v);
      }
      return obj;
    });
    const headers = Object.keys(normalizedRows[0] ?? {});
    return {
      headers,
      rows: normalizedRows,
      hashSource: JSON.stringify(normalizedRows),
    };
  }

  if (input.sourceType === "EXCEL") {
    if (!input.fileBase64) {
      throw new BadRequestError("Excel file content is required");
    }
    const base64Clean = input.fileBase64.includes(",")
      ? input.fileBase64.split(",")[1]!
      : input.fileBase64;
    const buffer = Buffer.from(base64Clean, "base64");
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
    } catch {
      throw new BadRequestError(
        "Unable to read Excel (.xlsx) file. Please ensure it is a valid, unencrypted .xlsx workbook.",
      );
    }
    const sheet = workbook.worksheets[0];
    if (!sheet) {
      throw new BadRequestError("Uploaded Excel workbook has no worksheets");
    }

    const headers: string[] = [];
    const seenHeaders = new Map<string, number>();
    const headerRow = sheet.getRow(1);
    const maxCols = Math.max(headerRow.cellCount, sheet.columnCount);
    for (let col = 1; col <= maxCols; col++) {
      const baseName = cleanCellValue(headerRow.getCell(col).value) || `Column ${col}`;
      const count = seenHeaders.get(baseName) ?? 0;
      seenHeaders.set(baseName, count + 1);
      headers.push(count > 0 ? `${baseName} (${count + 1})` : baseName);
    }

    const parsedRows: Array<Record<string, string>> = [];
    for (let rIdx = 2; rIdx <= sheet.rowCount; rIdx++) {
      const row = sheet.getRow(rIdx);
      const record: Record<string, string> = {};
      let hasAnyValue = false;
      for (let cIdx = 0; cIdx < headers.length; cIdx++) {
        const key = headers[cIdx]!;
        const val = cleanCellValue(row.getCell(cIdx + 1).value);
        if (val) hasAnyValue = true;
        record[key] = val;
      }
      if (hasAnyValue) {
        parsedRows.push(record);
      }
    }

    return {
      headers,
      rows: parsedRows,
      hashSource: buffer.toString("base64"),
    };
  }

  // CSV or PASTE
  const textContent = input.rawText
    ? input.rawText
    : input.fileBase64
      ? Buffer.from(
          input.fileBase64.includes(",") ? input.fileBase64.split(",")[1]! : input.fileBase64,
          "base64",
        ).toString("utf8")
      : "";

  if (!textContent.trim()) {
    throw new BadRequestError("CSV or pasted tabular data is empty");
  }

  const parsed = Papa.parse<Record<string, unknown>>(textContent.trim(), {
    header: true,
    skipEmptyLines: "greedy",
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new BadRequestError(`Failed to parse tabular data: ${parsed.errors[0]?.message}`);
  }

  const headers = parsed.meta.fields?.filter(Boolean) ?? [];
  const parsedRows = parsed.data.map((row) => {
    const clean: Record<string, string> = {};
    for (const h of headers) {
      clean[h] = cleanCellValue(row[h]);
    }
    return clean;
  });

  return {
    headers,
    rows: parsedRows,
    hashSource: textContent.trim(),
  };
}

export function suggestColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as Array<
    [keyof ColumnMapping, string[]]
  >) {
    const matched = headers.find((h) => {
      const lower = h.trim().toLowerCase();
      return aliases.includes(lower) || lower === field.toLowerCase();
    });
    if (matched) {
      mapping[field] = matched;
    }
  }
  return mapping;
}

function mapRawRowToLeadInput(
  raw: Record<string, string>,
  mapping: ColumnMapping,
): RecordRowInput {
  const pick = (field: keyof ColumnMapping): string | null => {
    const col = mapping[field];
    if (col && raw[col] !== undefined) return raw[col]!;
    if (raw[field] !== undefined) return raw[field]!;
    return null;
  };

  return {
    companyName: pick("companyName"),
    contactName: pick("contactName"),
    designation: pick("designation"),
    phone: pick("phone"),
    email: pick("email"),
    sector: pick("sector"),
    subSector: pick("subSector"),
    city: pick("city"),
    state: pick("state"),
    dataSource: pick("dataSource"),
  };
}

export async function previewImportHeaders(input: PreviewHeadersInput) {
  const parsed = await parseTabularInput(input);
  if (parsed.rows.length === 0) {
    throw new BadRequestError("No data rows found in file or pasted text");
  }
  const suggestedMapping = suggestColumnMapping(parsed.headers);
  return {
    headers: parsed.headers,
    suggestedMapping,
    totalRows: parsed.rows.length,
    sampleRows: parsed.rows.slice(0, 5),
  };
}

export async function stageImportBatch(
  auth: AuthenticatedContext,
  input: StageImportInput,
  meta: RequestMeta,
) {
  const parsed = await parseTabularInput(input);
  if (parsed.rows.length === 0) {
    throw new BadRequestError("No data rows found to stage");
  }
  if (parsed.rows.length > 2000) {
    throw new BadRequestError("Maximum 2,000 rows per import batch");
  }

  const fileHash = crypto.createHash("sha256").update(parsed.hashSource).digest("hex");

  const alreadyCommitted = await prisma.importBatch.findFirst({
    where: {
      fileHash,
      status: { in: ["COMMITTED", "PARTIALLY_COMMITTED"] },
    },
    select: { id: true, fileName: true, committedAt: true },
  });

  if (alreadyCommitted) {
    throw new ConflictError(
      `This exact dataset was already imported in batch ${alreadyCommitted.id}`,
      { existingBatchId: alreadyCommitted.id },
    );
  }

  const mapping: ColumnMapping = {
    ...suggestColumnMapping(parsed.headers),
    ...(input.columnMapping ?? {}),
  };

  // Fetch active existing contacts to detect DB duplicates in one query
  const existingContacts = await prisma.masterRecord.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      recordCode: true,
      primaryContact: {
        select: { normalizedPhone: true, email: true },
      },
    },
  });

  const phoneToRecord = new Map<string, { id: string; recordCode: string }>();
  const emailToRecord = new Map<string, { id: string; recordCode: string }>();
  for (const rec of existingContacts) {
    if (rec.primaryContact?.normalizedPhone) {
      phoneToRecord.set(rec.primaryContact.normalizedPhone, {
        id: rec.id,
        recordCode: rec.recordCode,
      });
    }
    if (rec.primaryContact?.email) {
      emailToRecord.set(rec.primaryContact.email.toLowerCase(), {
        id: rec.id,
        recordCode: rec.recordCode,
      });
    }
  }

  const seenBatchPhones = new Set<string>();
  const seenBatchEmails = new Set<string>();

  let validRows = 0;
  let invalidRows = 0;
  let duplicateRows = 0;

  const stagedPayloads = parsed.rows.map((raw, idx) => {
    const mapped = mapRawRowToLeadInput(raw, mapping);
    const validation = validateLeadRow(mapped);
    const errors = [...validation.errors];
    let status: ImportRowStatus = validation.valid ? "VALID" : "INVALID";
    let duplicateOfRecordId: string | null = null;

    if (validation.valid) {
      const np = validation.normalized.normalizedPhone;
      const em = validation.normalized.email;

      if (np && phoneToRecord.has(np)) {
        const match = phoneToRecord.get(np)!;
        status = "DUPLICATE";
        duplicateOfRecordId = match.id;
        errors.push(`Phone already exists in record ${match.recordCode}`);
      } else if (em && emailToRecord.has(em)) {
        const match = emailToRecord.get(em)!;
        status = "DUPLICATE";
        duplicateOfRecordId = match.id;
        errors.push(`Email already exists in record ${match.recordCode}`);
      } else if ((np && seenBatchPhones.has(np)) || (em && seenBatchEmails.has(em))) {
        status = "DUPLICATE";
        errors.push("Duplicate phone or email within this import batch");
      } else {
        if (np) seenBatchPhones.add(np);
        if (em) seenBatchEmails.add(em);
      }
    }

    if (status === "VALID") validRows += 1;
    else if (status === "DUPLICATE") duplicateRows += 1;
    else invalidRows += 1;

    return {
      rowNumber: idx + 1,
      rawDataJson: raw,
      normalizedDataJson: validation.normalized,
      validationStatus: status,
      errorsJson: errors.length > 0 ? errors : undefined,
      duplicateOfRecordId,
    };
  });

  const batch = await prisma.$transaction(async (tx) => {
    const createdBatch = await tx.importBatch.create({
      data: {
        uploadedById: auth.user.id,
        sourceType: input.sourceType,
        fileName:
          input.fileName ??
          (input.sourceType === "PASTE" ? "Pasted Data" : "uploaded-file"),
        fileHash,
        status: "VALIDATED",
        totalRows: stagedPayloads.length,
        validRows,
        invalidRows,
        duplicateRows,
        summaryJson: {
          headers: parsed.headers,
          mapping,
        },
      },
    });

    await tx.importStagingRow.createMany({
      data: stagedPayloads.map((row) => ({
        batchId: createdBatch.id,
        rowNumber: row.rowNumber,
        rawDataJson: row.rawDataJson,
        normalizedDataJson: row.normalizedDataJson,
        validationStatus: row.validationStatus,
        ...(row.errorsJson !== undefined ? { errorsJson: row.errorsJson } : {}),
        duplicateOfRecordId: row.duplicateOfRecordId,
      })),
    });

    await recordAuditLog(tx, {
      actorId: auth.user.id,
      activeRoleId: auth.activeRole.id,
      entityType: "ImportBatch",
      entityId: createdBatch.id,
      action: "IMPORT_STAGED",
      afterJson: {
        sourceType: input.sourceType,
        totalRows: stagedPayloads.length,
        validRows,
        invalidRows,
        duplicateRows,
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return tx.importBatch.findUniqueOrThrow({
      where: { id: createdBatch.id },
      include: {
        stagingRows: {
          orderBy: { rowNumber: "asc" },
        },
      },
    });
  }, TX_OPTS);

  return batch;
}

export async function listImportBatches() {
  return prisma.importBatch.findMany({
    take: 30,
    orderBy: { createdAt: "desc" },
    include: {
      uploadedBy: {
        select: { id: true, fullName: true },
      },
    },
  });
}

export async function getImportBatchDetails(batchId: string) {
  const batch = await prisma.importBatch.findUnique({
    where: { id: batchId },
    include: {
      uploadedBy: { select: { id: true, fullName: true } },
      stagingRows: { orderBy: { rowNumber: "asc" } },
    },
  });

  if (!batch) {
    throw new NotFoundError("Import batch not found");
  }
  return batch;
}

export async function updateStagingRow(
  auth: AuthenticatedContext,
  batchId: string,
  rowId: string,
  input: UpdateStagingRowInput,
  meta: RequestMeta,
) {
  const batch = await prisma.importBatch.findUnique({
    where: { id: batchId },
    include: { stagingRows: true },
  });

  if (!batch) {
    throw new NotFoundError("Import batch not found");
  }
  if (batch.status === "COMMITTED") {
    throw new BadRequestError("Cannot edit rows of an already committed import batch");
  }

  const targetRow = batch.stagingRows.find((r) => r.id === rowId);
  if (!targetRow) {
    throw new NotFoundError("Staging row not found");
  }
  if (targetRow.validationStatus === "COMMITTED") {
    throw new BadRequestError("Row has already been committed");
  }

  const prevNorm = (targetRow.normalizedDataJson ?? {}) as RecordRowInput;
  const mergedInput: RecordRowInput = {
    companyName: input.companyName !== undefined ? input.companyName : prevNorm.companyName,
    contactName: input.contactName !== undefined ? input.contactName : prevNorm.contactName,
    designation: input.designation !== undefined ? input.designation : prevNorm.designation,
    phone: input.phone !== undefined ? input.phone : prevNorm.phone,
    email: input.email !== undefined ? input.email : prevNorm.email,
    sector: input.sector !== undefined ? input.sector : prevNorm.sector,
    subSector: input.subSector !== undefined ? input.subSector : prevNorm.subSector,
    city: input.city !== undefined ? input.city : prevNorm.city,
    state: input.state !== undefined ? input.state : prevNorm.state,
    dataSource: input.dataSource !== undefined ? input.dataSource : prevNorm.dataSource,
  };

  const validation = validateLeadRow(mergedInput);
  const errors = [...validation.errors];
  let nextStatus: ImportRowStatus = validation.valid ? "VALID" : "INVALID";
  let duplicateOfRecordId: string | null = null;

  if (validation.valid) {
    const np = validation.normalized.normalizedPhone;
    const em = validation.normalized.email;

    const dupWhere: Array<Record<string, unknown>> = [];
    if (np) dupWhere.push({ primaryContact: { normalizedPhone: np } });
    if (em) dupWhere.push({ primaryContact: { email: em } });

    if (dupWhere.length > 0) {
      const dbMatch = await prisma.masterRecord.findFirst({
        where: { deletedAt: null, OR: dupWhere },
        select: { id: true, recordCode: true },
      });
      if (dbMatch) {
        nextStatus = "DUPLICATE";
        duplicateOfRecordId = dbMatch.id;
        errors.push(`Matches existing record ${dbMatch.recordCode}`);
      }
    }

    if (nextStatus === "VALID") {
      const siblingDup = batch.stagingRows.find((r) => {
        if (r.id === rowId || r.validationStatus === "INVALID") return false;
        const n = (r.normalizedDataJson ?? {}) as {
          normalizedPhone?: string | null;
          email?: string | null;
        };
        return Boolean(
          (np && n.normalizedPhone === np) || (em && n.email === em),
        );
      });
      if (siblingDup) {
        nextStatus = "DUPLICATE";
        errors.push(`Duplicates row #${siblingDup.rowNumber} in this batch`);
      }
    }
  }

  return prisma.$transaction(async (tx) => {
    const updatedRow = await tx.importStagingRow.update({
      where: { id: rowId },
      data: {
        normalizedDataJson: validation.normalized,
        validationStatus: nextStatus,
        errorsJson: errors.length > 0 ? errors : [],
        duplicateOfRecordId,
      },
    });

    const allRows = await tx.importStagingRow.findMany({ where: { batchId } });
    const validRows = allRows.filter((r) => r.validationStatus === "VALID").length;
    const invalidRows = allRows.filter((r) => r.validationStatus === "INVALID").length;
    const duplicateRows = allRows.filter((r) => r.validationStatus === "DUPLICATE").length;

    const updatedBatch = await tx.importBatch.update({
      where: { id: batchId },
      data: { validRows, invalidRows, duplicateRows },
    });

    await recordAuditLog(tx, {
      actorId: auth.user.id,
      activeRoleId: auth.activeRole.id,
      entityType: "ImportStagingRow",
      entityId: rowId,
      action: "IMPORT_ROW_CORRECTED",
      afterJson: {
        batchId,
        rowNumber: updatedRow.rowNumber,
        validationStatus: nextStatus,
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return { row: updatedRow, batch: updatedBatch };
  }, TX_OPTS);
}

export async function commitImportBatch(
  auth: AuthenticatedContext,
  batchId: string,
  input: CommitBatchInput,
  meta: RequestMeta,
) {
  const batch = await prisma.importBatch.findUnique({
    where: { id: batchId },
    include: {
      stagingRows: { orderBy: { rowNumber: "asc" } },
    },
  });

  if (!batch) {
    throw new NotFoundError("Import batch not found");
  }
  if (batch.status === "COMMITTED") {
    throw new ConflictError("Import batch has already been committed");
  }

  const validRows = batch.stagingRows.filter((r) => r.validationStatus === "VALID");
  if (validRows.length === 0) {
    throw new BadRequestError("No valid rows available to commit in this batch");
  }

  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const companiesData: Prisma.CompanyCreateManyInput[] = [];
    const contactsData: Prisma.ContactCreateManyInput[] = [];
    const recordsData: Prisma.MasterRecordCreateManyInput[] = [];
    const rowUpdates: Array<{ rowId: string; recordId: string }> = [];

    for (const row of validRows) {
      const norm = row.normalizedDataJson as {
        companyName: string;
        contactName: string;
        designation?: string | null;
        phone?: string | null;
        normalizedPhone?: string | null;
        email?: string | null;
        sector?: string | null;
        subSector?: string | null;
        city?: string | null;
        state?: string | null;
        dataSource?: string | null;
      };

      const companyId = crypto.randomUUID();
      const contactId = crypto.randomUUID();
      const recordId = crypto.randomUUID();

      companiesData.push({
        id: companyId,
        name: norm.companyName,
        sector: norm.sector ?? null,
        subSector: norm.subSector ?? null,
        city: norm.city ?? null,
        state: norm.state ?? null,
      });

      contactsData.push({
        id: contactId,
        companyId,
        fullName: norm.contactName,
        designation: norm.designation ?? null,
        phone: norm.phone ?? null,
        normalizedPhone: norm.normalizedPhone ?? null,
        email: norm.email ?? null,
        isPrimary: true,
      });

      recordsData.push({
        id: recordId,
        recordCode: generateRecordCode(),
        companyId,
        primaryContactId: contactId,
        dataSource: norm.dataSource ?? batch.sourceType,
        verificationStatus: input.markVerified ? "VERIFIED" : "PENDING",
        verifiedById: input.markVerified ? auth.user.id : null,
        verifiedAt: input.markVerified ? now : null,
        importBatchId: batch.id,
      });

      rowUpdates.push({ rowId: row.id, recordId });
    }

    await tx.company.createMany({ data: companiesData });
    await tx.contact.createMany({ data: contactsData });
    await tx.masterRecord.createMany({ data: recordsData });

    const valuesSql = Prisma.join(
      rowUpdates.map((u) => Prisma.sql`(${u.rowId}, ${u.recordId})`),
    );
    await tx.$executeRaw`
      UPDATE "import_staging_rows" AS r
      SET "validation_status" = 'COMMITTED',
          "committed_record_id" = v.record_id,
          "updated_at" = ${now}
      FROM (VALUES ${valuesSql}) AS v(row_id, record_id)
      WHERE r.id = v.row_id
    `;

    const committedCount = rowUpdates.length;

    const remainingIssues = batch.invalidRows + batch.duplicateRows;
    const nextBatchStatus =
      remainingIssues > 0 ? "PARTIALLY_COMMITTED" : "COMMITTED";

    const updatedBatch = await tx.importBatch.update({
      where: { id: batch.id },
      data: {
        status: nextBatchStatus,
        committedRows: batch.committedRows + committedCount,
        committedAt: now,
      },
    });

    await recordAuditLog(tx, {
      actorId: auth.user.id,
      activeRoleId: auth.activeRole.id,
      entityType: "ImportBatch",
      entityId: batch.id,
      action: "IMPORT_COMMITTED",
      afterJson: {
        committedCount,
        status: nextBatchStatus,
        skippedInvalid: batch.invalidRows,
        skippedDuplicate: batch.duplicateRows,
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return {
      batchId: updatedBatch.id,
      status: updatedBatch.status,
      committedCount,
      invalidRows: updatedBatch.invalidRows,
      duplicateRows: updatedBatch.duplicateRows,
    };
  }, TX_OPTS);
}
