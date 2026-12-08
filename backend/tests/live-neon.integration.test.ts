import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const shouldRun = process.env.RUN_LIVE_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const describeLive = shouldRun ? describe : describe.skip;

const TX_OPTS = { maxWait: 10_000, timeout: 20_000 };

describeLive(
  "Live Neon PostgreSQL Verification (Constraints, Triggers, Transactions & Audit)",
  { timeout: 30_000 },
  () => {
    const prisma = new PrismaClient();
    const suffix = `verify_${Date.now()}`;
    let actorId = "";
    let companyId = "";
    let recordId = "";

    beforeAll(async () => {
      const admin = await prisma.user.findFirst({ where: { isActive: true } });
      if (!admin) {
        throw new Error("Run pnpm prisma:seed before running live DB verification tests");
      }
      actorId = admin.id;

      const company = await prisma.company.create({
        data: {
          name: `Verification Corp ${suffix}`,
          sector: "FinTech",
          state: "Maharashtra",
        },
      });
      companyId = company.id;

      const record = await prisma.masterRecord.create({
        data: {
          recordCode: `REC-${suffix}`,
          companyId,
          dataSource: "VERIFICATION_TEST",
        },
      });
      recordId = record.id;
    }, 30_000);

    afterAll(async () => {
      // Clean up any verification test records safely (clear active assignment before delete)
      const testRecords = await prisma.masterRecord.findMany({
        where: { dataSource: "VERIFICATION_TEST" },
        select: { id: true, companyId: true },
      });
      const testRecordIds = testRecords.map((r) => r.id);
      const testCompanyIds = testRecords.map((r) => r.companyId);

      if (testRecordIds.length > 0) {
        await prisma.$transaction(async (tx) => {
          await tx.masterRecord.updateMany({
            where: { id: { in: testRecordIds } },
            data: { activeAssignmentId: null, currentCallerId: null },
          });
          await tx.callerAssignment.updateMany({
            where: { recordId: { in: testRecordIds }, isActive: true },
            data: { isActive: false, unassignedAt: new Date() },
          });
        }, TX_OPTS);

        await prisma.auditLog.deleteMany({
          where: { entityId: { in: testRecordIds } },
        });
        await prisma.masterRecord.deleteMany({
          where: { id: { in: testRecordIds } },
        });
      }

      if (testCompanyIds.length > 0 || companyId) {
        await prisma.company.deleteMany({
          where: { id: { in: [...new Set([...testCompanyIds, companyId].filter(Boolean))] } },
        });
      }

      await prisma.dailyTarget.deleteMany({
        where: { revisionReason: { contains: "verify_" } },
      });
      await prisma.importBatch.deleteMany({
        where: { fileName: { contains: "rollback_verify_" } },
      });
      await prisma.$disconnect();
    }, 30_000);

    it("1. verifies live Neon connectivity", async () => {
      const res = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 as ok`;
      expect(res[0]?.ok).toBe(1);
    });

    it("2. enforces MasterRecord <-> CallerAssignment consistency trigger and allows valid transactional assignment", async () => {
      // Attempt inconsistent direct assignment (currentCallerId without activeAssignmentId)
      await expect(
        prisma.masterRecord.update({
          where: { id: recordId },
          data: { currentCallerId: actorId },
        }),
      ).rejects.toThrow(/chk_master_records_assignment_pair|inconsistent|cannot have current_caller_id/i);

      // Attempt creating an active CallerAssignment without updating MasterRecord.activeAssignmentId
      await expect(
        prisma.callerAssignment.create({
          data: {
            recordId,
            callerId: actorId,
            assignedById: actorId,
            isActive: true,
            reason: "Should fail deferred trigger",
          },
        }),
      ).rejects.toThrow(/has active CallerAssignment rows while active_assignment_id is NULL/i);

      // Valid atomic assignment inside transaction
      const assignment = await prisma.$transaction(async (tx) => {
        const created = await tx.callerAssignment.create({
          data: {
            recordId,
            callerId: actorId,
            assignedById: actorId,
            isActive: true,
            reason: `Initial assignment ${suffix}`,
          },
        });

        await tx.masterRecord.update({
          where: { id: recordId },
          data: {
            activeAssignmentId: created.id,
            currentCallerId: actorId,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId,
            entityType: "MasterRecord",
            entityId: recordId,
            action: "ASSIGNMENT_CREATED",
            afterJson: { assignmentId: created.id, callerId: actorId },
          },
        });

        return created;
      }, TX_OPTS);

      expect(assignment.isActive).toBe(true);

      // Partial unique index prevents creating a second active CallerAssignment for the same record
      await expect(
        prisma.callerAssignment.create({
          data: {
            recordId,
            callerId: actorId,
            assignedById: actorId,
            isActive: true,
          },
        }),
      ).rejects.toThrow();

      // Cleanly unassign in transaction
      await prisma.$transaction(async (tx) => {
        await tx.masterRecord.update({
          where: { id: recordId },
          data: { activeAssignmentId: null, currentCallerId: null },
        });
        await tx.callerAssignment.update({
          where: { id: assignment.id },
          data: { isActive: false, unassignedAt: new Date() },
        });
      }, TX_OPTS);
    });

    it("3. enforces one active DailyTarget per (caller, stage, date) with revision history", async () => {
      const targetDate = new Date("2099-12-31T00:00:00.000Z");

      const rev1 = await prisma.dailyTarget.create({
        data: {
          callerId: actorId,
          stage: "D1",
          targetDate,
          targetCount: 25,
          revision: 1,
          isActive: true,
          revisionReason: `Initial ${suffix}`,
          createdById: actorId,
        },
      });

      // Second active row for same caller/stage/date must fail
      await expect(
        prisma.dailyTarget.create({
          data: {
            callerId: actorId,
            stage: "D1",
            targetDate,
            targetCount: 30,
            revision: 2,
            isActive: true,
            revisionReason: `Duplicate active ${suffix}`,
            createdById: actorId,
          },
        }),
      ).rejects.toThrow();

      // Valid revision supersedes rev1 inside a transaction
      const rev2 = await prisma.$transaction(async (tx) => {
        await tx.dailyTarget.update({
          where: { id: rev1.id },
          data: { isActive: false },
        });
        const created = await tx.dailyTarget.create({
          data: {
            callerId: actorId,
            stage: "D1",
            targetDate,
            targetCount: 30,
            revision: 2,
            isActive: true,
            revisionReason: `Revised ${suffix}`,
            createdById: actorId,
          },
        });
        await tx.dailyTarget.update({
          where: { id: rev1.id },
          data: { supersededById: created.id },
        });
        return created;
      }, TX_OPTS);

      expect(rev2.revision).toBe(2);
      expect(rev2.isActive).toBe(true);
    });

    it("4. rolls back entire import batch transaction on failure", async () => {
      const fileName = `rollback_${suffix}.xlsx`;

      await expect(
        prisma.$transaction(async (tx) => {
          const batch = await tx.importBatch.create({
            data: {
              uploadedById: actorId,
              sourceType: "EXCEL",
              fileName,
              totalRows: 2,
              status: "STAGED",
            },
          });

          await tx.importStagingRow.create({
            data: {
              batchId: batch.id,
              rowNumber: 1,
              rawDataJson: { company: "Should Rollback" },
              validationStatus: "VALID",
            },
          });

          throw new Error("Simulated import validation/commit failure");
        }, TX_OPTS),
      ).rejects.toThrow(/Simulated import validation/);

      const persistedBatches = await prisma.importBatch.count({
        where: { fileName },
      });
      expect(persistedBatches).toBe(0);
    });

    it("5. preserves stage history & stage details and rejects no-op stage transitions", async () => {
      await prisma.$transaction(async (tx) => {
        await tx.masterRecord.update({
          where: { id: recordId },
          data: { currentStage: "D1", pushedToLeadAt: new Date() },
        });

        await tx.leadD1Detail.create({
          data: {
            recordId,
            callStatus: "ANSWERED",
            leadTemperature: "WARM",
            isQualified: true,
            qualifiedAt: new Date(),
          },
        });

        await tx.stageTransition.create({
          data: {
            recordId,
            fromStage: "MASTER",
            toStage: "D1",
            movedById: actorId,
            reason: "Verified lead pushed to D1",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId,
            entityType: "MasterRecord",
            entityId: recordId,
            action: "STAGE_TRANSITION",
            beforeJson: { stage: "MASTER" },
            afterJson: { stage: "D1" },
          },
        });
      }, TX_OPTS);

      // Duplicate/no-op transition (D1 -> D1) rejected by CHECK constraint
      await expect(
        prisma.stageTransition.create({
          data: {
            recordId,
            fromStage: "D1",
            toStage: "D1",
            movedById: actorId,
          },
        }),
      ).rejects.toThrow(/chk_stage_transitions_distinct/);

      const auditCount = await prisma.auditLog.count({
        where: { entityId: recordId },
      });
      expect(auditCount).toBeGreaterThanOrEqual(2);
    });
  },
);
