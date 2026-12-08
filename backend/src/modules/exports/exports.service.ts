import ExcelJS from "exceljs";
import Papa from "papaparse";
import { prisma } from "../../config/prisma.js";
import type { AuthenticatedContext } from "../../types/auth.js";
import { recordAuditLog } from "../../utils/audit.js";
import { BadRequestError } from "../../utils/errors.js";
import {
  buildMasterRecordWhere,
  type RequestMeta,
} from "../master-data/masterData.service.js";
import type { ExportMasterDataQuery } from "./exports.validator.js";

const EXPORT_COLUMNS = [
  { header: "Record ID", key: "recordCode", width: 20 },
  { header: "Company Name", key: "companyName", width: 28 },
  { header: "Contact Person", key: "contactName", width: 22 },
  { header: "Designation", key: "designation", width: 20 },
  { header: "Phone", key: "phone", width: 18 },
  { header: "Email", key: "email", width: 28 },
  { header: "Sector", key: "sector", width: 18 },
  { header: "Sub-Sector", key: "subSector", width: 18 },
  { header: "City", key: "city", width: 16 },
  { header: "State", key: "state", width: 16 },
  { header: "Data Source", key: "dataSource", width: 16 },
  { header: "Verification Status", key: "verificationStatus", width: 18 },
  { header: "Stage", key: "currentStage", width: 12 },
  { header: "Assigned Caller", key: "callerName", width: 22 },
  { header: "Created At", key: "createdAt", width: 22 },
];

export async function exportMasterDataFile(
  auth: AuthenticatedContext,
  query: ExportMasterDataQuery,
  meta: RequestMeta,
) {
  let where = buildMasterRecordWhere(query);

  if (query.scope === "selected") {
    const ids = (query.ids ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (ids.length === 0) {
      throw new BadRequestError("Select at least one record for selected export");
    }
    where = { AND: [{ deletedAt: null }, { id: { in: ids } }] };
  } else if (query.scope === "all") {
    where = { deletedAt: null };
  }

  const records = await prisma.masterRecord.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      company: true,
      primaryContact: true,
      currentCaller: { select: { fullName: true } },
    },
  });

  const rows = records.map((r) => ({
    recordCode: r.recordCode,
    companyName: r.company.name,
    contactName: r.primaryContact?.fullName ?? "",
    designation: r.primaryContact?.designation ?? "",
    phone: r.primaryContact?.phone ?? "",
    email: r.primaryContact?.email ?? "",
    sector: r.company.sector ?? "",
    subSector: r.company.subSector ?? "",
    city: r.company.city ?? "",
    state: r.company.state ?? "",
    dataSource: r.dataSource ?? "",
    verificationStatus: r.verificationStatus,
    currentStage: r.currentStage,
    callerName: r.currentCaller?.fullName ?? "",
    createdAt: r.createdAt.toISOString(),
  }));

  await prisma.$transaction(async (tx) => {
    const log = await tx.exportLog.create({
      data: {
        exportedById: auth.user.id,
        module: "MASTER_DATA",
        scope: query.scope,
        format: query.format,
        recordCount: rows.length,
        filtersJson: query,
      },
    });

    await recordAuditLog(tx, {
      actorId: auth.user.id,
      activeRoleId: auth.activeRole.id,
      entityType: "ExportLog",
      entityId: log.id,
      action: "MASTER_DATA_EXPORTED",
      afterJson: {
        scope: query.scope,
        format: query.format,
        recordCount: rows.length,
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });
  });

  const dateStamp = new Date().toISOString().slice(0, 10);

  if (query.format === "csv") {
    const csvRows = rows.map((row) => ({
      "Record ID": row.recordCode,
      "Company Name": row.companyName,
      "Contact Person": row.contactName,
      Designation: row.designation,
      Phone: row.phone,
      Email: row.email,
      Sector: row.sector,
      "Sub-Sector": row.subSector,
      City: row.city,
      State: row.state,
      "Data Source": row.dataSource,
      "Verification Status": row.verificationStatus,
      Stage: row.currentStage,
      "Assigned Caller": row.callerName,
      "Created At": row.createdAt,
    }));
    const csv = Papa.unparse(csvRows, {
      columns: EXPORT_COLUMNS.map((c) => c.header),
    });
    return {
      fileName: `aim-master-data-${dateStamp}.csv`,
      mimeType: "text/csv; charset=utf-8",
      buffer: Buffer.from(csv, "utf8"),
    };
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Master Data");
  sheet.columns = EXPORT_COLUMNS;
  sheet.getRow(1).font = { bold: true };
  for (const row of rows) {
    sheet.addRow(row);
  }
  const arrayBuffer = await workbook.xlsx.writeBuffer();

  return {
    fileName: `aim-master-data-${dateStamp}.xlsx`,
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: Buffer.from(arrayBuffer),
  };
}
