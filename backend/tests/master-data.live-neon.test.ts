import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import ExcelJS from "exceljs";
import dotenv from "dotenv";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const shouldRun = process.env.RUN_LIVE_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const describeLive = shouldRun ? describe.sequential : describe.skip;

describeLive(
  "Module 2 — Master Data, Imports & Exports Live Neon Integration (All 19 Workflows + RBAC)",
  () => {
    const prisma = new PrismaClient();
    let app: ReturnType<Awaited<typeof import("../src/app.js")>["createApp"]>;
    const suffix = `md_${Date.now()}`;
    const testPwd = "MasterDataTest!2026";
    let adminUserId = "";
    let callerAId = "";
    let callerBId = "";
    let callerOnlyUserId = "";
    let record1Id = "";
    const createdCompanyIds = new Set<string>();
    const createdBatchIds = new Set<string>();
    let adminAgent: ReturnType<typeof request.agent>;

    beforeAll(async () => {
      const mod = await import("../src/app.js");
      app = mod.createApp();

      const hash = await bcrypt.hash(testPwd, 4);
      const adminRole = await prisma.role.findUniqueOrThrow({ where: { code: "OPERATIONS_ADMIN" } });
      const callerRole = await prisma.role.findUniqueOrThrow({ where: { code: "CALLER_EXECUTIVE" } });

      const [adminUser, callerA, callerB, callerOnly] = await Promise.all([
        prisma.user.create({
          data: {
            email: `md_admin_${suffix}@fundsroom.test`,
            passwordHash: hash,
            fullName: `MD Admin ${suffix}`,
            designation: "Ops Admin",
            userRoles: { create: [{ roleId: adminRole.id, isDefault: true }] },
          },
        }),
        prisma.user.create({
          data: {
            email: `md_callerA_${suffix}@fundsroom.test`,
            passwordHash: hash,
            fullName: `MD CallerA ${suffix}`,
            designation: "Caller",
            userRoles: { create: [{ roleId: callerRole.id, isDefault: true }] },
          },
        }),
        prisma.user.create({
          data: {
            email: `md_callerB_${suffix}@fundsroom.test`,
            passwordHash: hash,
            fullName: `MD CallerB ${suffix}`,
            designation: "Caller",
            userRoles: { create: [{ roleId: callerRole.id, isDefault: true }] },
          },
        }),
        prisma.user.create({
          data: {
            email: `md_restricted_${suffix}@fundsroom.test`,
            passwordHash: hash,
            fullName: `MD Restricted ${suffix}`,
            designation: "Caller",
            userRoles: { create: [{ roleId: callerRole.id, isDefault: true }] },
          },
        }),
      ]);

      adminUserId = adminUser.id;
      callerAId = callerA.id;
      callerBId = callerB.id;
      callerOnlyUserId = callerOnly.id;

      adminAgent = request.agent(app);
      const loginRes = await adminAgent
        .post("/api/v1/auth/login")
        .send({ email: `md_admin_${suffix}@fundsroom.test`, password: testPwd });
      expect(loginRes.status).toBe(200);
    }, 60_000);

    afterAll(async () => {
      const testUsers = [adminUserId, callerAId, callerBId, callerOnlyUserId].filter(Boolean);

      const records = await prisma.masterRecord.findMany({
        where: {
          OR: [
            { company: { name: { contains: "md_" } } },
            { importBatchId: { in: Array.from(createdBatchIds) } },
          ],
        },
        select: { id: true, companyId: true },
      });

      const recIds = records.map((r) => r.id);
      for (const r of records) createdCompanyIds.add(r.companyId);

      if (recIds.length > 0) {
        await prisma.$transaction(
          async (tx) => {
            await tx.masterRecord.updateMany({
              where: { id: { in: recIds } },
              data: { activeAssignmentId: null, currentCallerId: null },
            });
            await tx.callerAssignment.updateMany({
              where: { recordId: { in: recIds }, isActive: true },
              data: { isActive: false, unassignedAt: new Date() },
            });
          },
          { maxWait: 10_000, timeout: 20_000 },
        );
        await prisma.masterRecord.deleteMany({ where: { id: { in: recIds } } });
      }

      if (createdBatchIds.size > 0) {
        await prisma.importBatch.deleteMany({
          where: { id: { in: Array.from(createdBatchIds) } },
        });
      }

      if (createdCompanyIds.size > 0) {
        await prisma.company.deleteMany({
          where: { id: { in: Array.from(createdCompanyIds) } },
        });
      }

      if (testUsers.length > 0) {
        await prisma.exportLog.deleteMany({ where: { exportedById: { in: testUsers } } });
        await prisma.auditLog.deleteMany({ where: { actorId: { in: testUsers } } });
        await prisma.session.deleteMany({ where: { userId: { in: testUsers } } });
        await prisma.user.deleteMany({ where: { id: { in: testUsers } } });
      }

      await prisma.$disconnect();
    }, 60_000);

    it(
      "1-9: create, edit, search (company/contact), multi-filter, verify, assign, reassign, and push to Lead/D1",
      async () => {
        // 1. Create a record
        const createRes = await adminAgent.post("/api/v1/master-data").send({
          companyName: `Alpha FinCorp ${suffix}`,
          contactName: `Rohan Mehta ${suffix}`,
          designation: "CFO",
          phone: "9811122233",
          email: `rohan_${suffix}@alpha.test`,
          sector: `FinTech_${suffix}`,
          subSector: "Lending",
          city: "Mumbai",
          state: `MH_${suffix}`,
          dataSource: `SRC_${suffix}`,
        });
        expect(createRes.status).toBe(201);
        record1Id = createRes.body.data.id as string;
        createdCompanyIds.add(createRes.body.data.companyId);

        // 2. Edit the record
        const editRes = await adminAgent
          .patch(`/api/v1/master-data/${record1Id}`)
          .send({ designation: "Managing Director" });
        expect(editRes.status).toBe(200);
        expect(editRes.body.data.primaryContact.designation).toBe("Managing Director");

        // 3 & 4 & 5. Search by company, search by contact, multi-filter
        const searchCompany = await adminAgent.get(
          `/api/v1/master-data?search=${encodeURIComponent(`Alpha FinCorp ${suffix}`)}`,
        );
        expect(searchCompany.status).toBe(200);
        expect(searchCompany.body.data.records.length).toBe(1);

        const searchContact = await adminAgent.get(
          `/api/v1/master-data?search=${encodeURIComponent(`Rohan Mehta ${suffix}`)}`,
        );
        expect(searchContact.body.data.records.length).toBe(1);

        const multiFilter = await adminAgent.get(
          `/api/v1/master-data?sector=${encodeURIComponent(`FinTech_${suffix}`)}&state=${encodeURIComponent(`MH_${suffix}`)}&dataSource=${encodeURIComponent(`SRC_${suffix}`)}`,
        );
        expect(multiFilter.body.data.records[0].id).toBe(record1Id);

        // 6. Verify record
        const verifyRes = await adminAgent.post("/api/v1/master-data/verify").send({
          recordIds: [record1Id],
          verificationStatus: "VERIFIED",
        });
        expect(verifyRes.status).toBe(200);
        expect(verifyRes.body.data.updatedCount).toBe(1);

        // 7. Assign caller A, then 8. Reassign caller B
        const assign1 = await adminAgent.post("/api/v1/master-data/assign").send({
          recordIds: [record1Id],
          callerId: callerAId,
          reason: "First assignment",
        });
        expect(assign1.status).toBe(200);
        expect(assign1.body.data.assignedCount).toBe(1);

        const assign2 = await adminAgent.post("/api/v1/master-data/assign").send({
          recordIds: [record1Id],
          callerId: callerBId,
          reason: "Reassignment",
        });
        expect(assign2.status).toBe(200);
        expect(assign2.body.data.assignedCount).toBe(1);

        const activeAssignments = await prisma.callerAssignment.count({
          where: { recordId: record1Id, isActive: true },
        });
        expect(activeAssignments).toBe(1);

        // 9. Push eligible record to Lead/D1 & reject duplicate push
        const pushRes = await adminAgent.post("/api/v1/master-data/push-to-lead").send({
          recordIds: [record1Id],
          reason: "Qualified master record",
        });
        expect(pushRes.status).toBe(200);
        expect(pushRes.body.data.pushedCount).toBe(1);

        const dupPush = await adminAgent.post("/api/v1/master-data/push-to-lead").send({
          recordIds: [record1Id],
        });
        expect(dupPush.body.data.pushedCount).toBe(0);
        expect(dupPush.body.data.skipped[0].reason).toMatch(/Already in stage D1/);
      },
      90_000,
    );

    it(
      "10, 13, 14: Excel (.xlsx) staged import, DB duplicate detection, invalid row correction, and transactional commit",
      async () => {
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet("Leads");
        ws.addRow(["Company Name", "Contact Person", "Phone", "Email", "Sector", "State"]);
        ws.addRow([
          `Excel Corp ${suffix}`,
          `Sonia ${suffix}`,
          "9822233344",
          `sonia_${suffix}@ex.test`,
          `FinTech_${suffix}`,
          `MH_${suffix}`,
        ]);
        ws.addRow([
          `Broken Excel ${suffix}`,
          `NoContact ${suffix}`,
          "123",
          "bad-email",
          `FinTech_${suffix}`,
          `MH_${suffix}`,
        ]);
        ws.addRow([
          `Dup Alpha ${suffix}`,
          `Dup ${suffix}`,
          "9811122233",
          `dup_${suffix}@ex.test`,
          `FinTech_${suffix}`,
          `MH_${suffix}`,
        ]);
        const xlsxBase64 = Buffer.from(await wb.xlsx.writeBuffer()).toString("base64");

        const stageXlsx = await adminAgent.post("/api/v1/imports/stage").send({
          sourceType: "EXCEL",
          fileName: `leads_${suffix}.xlsx`,
          fileBase64: xlsxBase64,
        });
        expect(stageXlsx.status).toBe(201);
        const xlsxBatchId = stageXlsx.body.data.id as string;
        createdBatchIds.add(xlsxBatchId);
        expect(stageXlsx.body.data.validRows).toBe(1);
        expect(stageXlsx.body.data.invalidRows).toBe(1);
        expect(stageXlsx.body.data.duplicateRows).toBe(1);

        const invalidRow = stageXlsx.body.data.stagingRows.find(
          (r: { validationStatus: string }) => r.validationStatus === "INVALID",
        );
        const fixRowRes = await adminAgent
          .patch(`/api/v1/imports/${xlsxBatchId}/rows/${invalidRow.id}`)
          .send({ phone: "9833344455", email: `fixed_${suffix}@ex.test` });
        expect(fixRowRes.status).toBe(200);
        expect(fixRowRes.body.data.row.validationStatus).toBe("VALID");
        expect(fixRowRes.body.data.batch.validRows).toBe(2);

        const commitXlsx = await adminAgent
          .post(`/api/v1/imports/${xlsxBatchId}/commit`)
          .send({ markVerified: false });
        expect(commitXlsx.status).toBe(200);
        expect(commitXlsx.body.data.committedCount).toBe(2);
      },
      90_000,
    );

    it(
      "11, 12, 14, 15, 16, 17: CSV import, Paste import with intra-batch duplicate, filtered Export, KPIs, and soft-delete",
      async () => {
        const csvText = `Company Name,Contact Person,Phone,Email,Sector\nCSV Co ${suffix},Neha ${suffix},9844455566,neha_${suffix}@csv.test,SaaS`;
        const stageCsv = await adminAgent.post("/api/v1/imports/stage").send({
          sourceType: "CSV",
          fileName: `leads_${suffix}.csv`,
          rawText: csvText,
        });
        expect(stageCsv.status).toBe(201);
        createdBatchIds.add(stageCsv.body.data.id);
        const commitCsv = await adminAgent
          .post(`/api/v1/imports/${stageCsv.body.data.id}/commit`)
          .send({});
        expect(commitCsv.status).toBe(200);
        expect(commitCsv.body.data.committedCount).toBe(1);

        const pasteText = [
          "Company Name\tContact Person\tPhone\tEmail",
          `Paste Co 1 ${suffix}\tAmit ${suffix}\t9855566677\tamit1_${suffix}@paste.test`,
          `Paste Co 2 ${suffix}\tAmit Dup ${suffix}\t9855566677\tamit2_${suffix}@paste.test`,
        ].join("\n");
        const stagePaste = await adminAgent.post("/api/v1/imports/stage").send({
          sourceType: "PASTE",
          rawText: pasteText,
        });
        expect(stagePaste.status).toBe(201);
        createdBatchIds.add(stagePaste.body.data.id);
        expect(stagePaste.body.data.validRows).toBe(1);
        expect(stagePaste.body.data.duplicateRows).toBe(1);
        const commitPaste = await adminAgent
          .post(`/api/v1/imports/${stagePaste.body.data.id}/commit`)
          .send({});
        expect(commitPaste.status).toBe(200);
        expect(commitPaste.body.data.committedCount).toBe(1);

        const exportCsv = await adminAgent.get(
          `/api/v1/exports/master-data?scope=filtered&format=csv&search=${encodeURIComponent(suffix)}`,
        );
        expect(exportCsv.status).toBe(200);
        expect(exportCsv.text).toContain("Record ID,Company Name");
        expect(exportCsv.text).toContain(`Alpha FinCorp ${suffix}`);

        const exportXlsx = await adminAgent.get(
          `/api/v1/exports/master-data?scope=filtered&format=xlsx&search=${encodeURIComponent(suffix)}`,
        );
        expect(exportXlsx.status).toBe(200);
        expect(exportXlsx.headers["content-type"]).toContain("spreadsheetml.sheet");

        const listOverview = await adminAgent.get("/api/v1/master-data");
        expect(listOverview.status).toBe(200);
        expect(listOverview.body.data.kpis.totalData).toBeGreaterThanOrEqual(5);
        expect(listOverview.body.data.kpis.pushedToLead).toBeGreaterThanOrEqual(1);

        const delRes = await adminAgent.post("/api/v1/master-data/delete").send({
          recordIds: [record1Id],
          confirmed: true,
          reason: "Cleanup test",
        });
        expect(delRes.status).toBe(200);
        expect(delRes.body.data.deletedCount).toBe(1);

        const afterDeleteSearch = await adminAgent.get(
          `/api/v1/master-data?search=${encodeURIComponent(`Alpha FinCorp ${suffix}`)}`,
        );
        expect(afterDeleteSearch.body.data.records.length).toBe(0);
      },
      90_000,
    );

    it(
      "18 & RBAC: verifies persisted audit logs and rejects unauthorized CALLER_EXECUTIVE mutations",
      async () => {
        const auditActions = await prisma.auditLog.findMany({
          where: { actorId: adminUserId },
          select: { action: true },
        });
        const actionSet = new Set(auditActions.map((a) => a.action));
        expect(actionSet.has("RECORD_CREATED")).toBe(true);
        expect(actionSet.has("RECORD_UPDATED")).toBe(true);
        expect(actionSet.has("RECORDS_VERIFICATION_UPDATED")).toBe(true);
        expect(actionSet.has("RECORDS_ASSIGNED")).toBe(true);
        expect(actionSet.has("PUSHED_TO_LEAD_D1")).toBe(true);
        expect(actionSet.has("IMPORT_STAGED")).toBe(true);
        expect(actionSet.has("IMPORT_ROW_CORRECTED")).toBe(true);
        expect(actionSet.has("IMPORT_COMMITTED")).toBe(true);
        expect(actionSet.has("MASTER_DATA_EXPORTED")).toBe(true);
        expect(actionSet.has("RECORDS_SOFT_DELETED")).toBe(true);

        const callerAgent = request.agent(app);
        await callerAgent
          .post("/api/v1/auth/login")
          .send({ email: `md_restricted_${suffix}@fundsroom.test`, password: testPwd });

        const forbiddenCreate = await callerAgent.post("/api/v1/master-data").send({
          companyName: "Blocked Co",
          contactName: "Blocked",
          phone: "9900011122",
        });
        expect(forbiddenCreate.status).toBe(403);

        const forbiddenAssign = await callerAgent.post("/api/v1/master-data/assign").send({
          recordIds: ["rec_1"],
          callerId: callerAId,
        });
        expect(forbiddenAssign.status).toBe(403);

        const forbiddenDelete = await callerAgent.post("/api/v1/master-data/delete").send({
          recordIds: ["rec_1"],
          confirmed: true,
        });
        expect(forbiddenDelete.status).toBe(403);
      },
      90_000,
    );
  },
);
