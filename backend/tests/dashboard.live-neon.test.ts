import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getMasterDashboardData } from "../src/modules/dashboard/dashboard.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const shouldRun = process.env.RUN_LIVE_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const describeLive = shouldRun ? describe : describe.skip;

const TX_OPTS = { maxWait: 10_000, timeout: 20_000 };

describeLive(
  "Module 1 — Master Dashboard Live Neon PostgreSQL Aggregation",
  { timeout: 30_000 },
  () => {
    const prisma = new PrismaClient();
    const suffix = `dash_${Date.now()}`;
    let callerAId = "";
    let callerBId = "";
    let companyId = "";
    const recordIds: string[] = [];

    beforeAll(async () => {
      const hash = await bcrypt.hash("TestPass!2026", 4);
      const [callerA, callerB, company] = await Promise.all([
        prisma.user.create({
          data: {
            email: `callerA_${suffix}@fundsroom.test`,
            passwordHash: hash,
            fullName: `Caller Alpha ${suffix}`,
            designation: "Senior Caller",
          },
        }),
        prisma.user.create({
          data: {
            email: `callerB_${suffix}@fundsroom.test`,
            passwordHash: hash,
            fullName: `Caller Beta ${suffix}`,
            designation: "Caller",
          },
        }),
        prisma.company.create({
          data: {
            name: `Dash Verify Co ${suffix}`,
            sector: "FinTech",
          },
        }),
      ]);

      callerAId = callerA.id;
      callerBId = callerB.id;
      companyId = company.id;

      // Create 3 MasterRecords: 2 assigned to Caller A, 1 assigned to Caller B
      const r1 = await prisma.masterRecord.create({
        data: { recordCode: `DASH-1-${suffix}`, companyId, currentStage: "C4", dataSource: "DASH_TEST" },
      });
      const r2 = await prisma.masterRecord.create({
        data: { recordCode: `DASH-2-${suffix}`, companyId, currentStage: "D1", dataSource: "DASH_TEST" },
      });
      const r3 = await prisma.masterRecord.create({
        data: { recordCode: `DASH-3-${suffix}`, companyId, currentStage: "D1", dataSource: "DASH_TEST" },
      });
      recordIds.push(r1.id, r2.id, r3.id);

      await prisma.$transaction(async (tx) => {
        const a1 = await tx.callerAssignment.create({
          data: { recordId: r1.id, callerId: callerAId, assignedById: callerAId, isActive: true },
        });
        const a2 = await tx.callerAssignment.create({
          data: { recordId: r2.id, callerId: callerAId, assignedById: callerAId, isActive: true },
        });
        const a3 = await tx.callerAssignment.create({
          data: { recordId: r3.id, callerId: callerBId, assignedById: callerBId, isActive: true },
        });
        await tx.masterRecord.update({
          where: { id: r1.id },
          data: { activeAssignmentId: a1.id, currentCallerId: callerAId },
        });
        await tx.masterRecord.update({
          where: { id: r2.id },
          data: { activeAssignmentId: a2.id, currentCallerId: callerAId },
        });
        await tx.masterRecord.update({
          where: { id: r3.id },
          data: { activeAssignmentId: a3.id, currentCallerId: callerBId },
        });
      }, TX_OPTS);

      // Use isolated future test window 2098-05-10 .. 2098-05-11 so production data doesn't interfere
      const day1 = new Date("2098-05-10T10:00:00.000Z");
      const day2 = new Date("2098-05-11T10:00:00.000Z");

      // Multiple activities on r1 by Caller A -> Unique Worked for Caller A should count r1 ONCE (total 2 unique with r2)
      const act1 = await prisma.activity.create({
        data: { recordId: r1.id, actorId: callerAId, stage: "D1", activityType: "CALL", occurredAt: day1 },
      });
      const act2 = await prisma.activity.create({
        data: { recordId: r1.id, actorId: callerAId, stage: "C1", activityType: "CALL", occurredAt: day2 },
      });
      const act3 = await prisma.activity.create({
        data: { recordId: r2.id, actorId: callerAId, stage: "D1", activityType: "CALL", occurredAt: day1 },
      });
      const act4 = await prisma.activity.create({
        data: { recordId: r3.id, actorId: callerBId, stage: "D1", activityType: "CALL", occurredAt: day2 },
      });

      // CallLogs: Caller A has 2 ANSWERED + 1 NOT_ANSWERED (66.7%), Caller B has 1 NOT_ANSWERED (0%)
      await prisma.callLog.createMany({
        data: [
          { activityId: act1.id, recordId: r1.id, callerId: callerAId, stage: "D1", callStatus: "ANSWERED", calledAt: day1 },
          { activityId: act2.id, recordId: r1.id, callerId: callerAId, stage: "C1", callStatus: "CONNECTED", calledAt: day2 },
          { activityId: act3.id, recordId: r2.id, callerId: callerAId, stage: "D1", callStatus: "NOT_ANSWERED", calledAt: day1 },
          { activityId: act4.id, recordId: r3.id, callerId: callerBId, stage: "D1", callStatus: "NOT_ANSWERED", calledAt: day2 },
        ],
      });

      // Meetings: 1 scheduled by Caller A on day1, 1 cancelled (excluded)
      await prisma.meeting.createMany({
        data: [
          { recordId: r1.id, organizerId: callerAId, stage: "C1", scheduledAt: day1, status: "COMPLETED" },
          { recordId: r2.id, organizerId: callerAId, stage: "D1", scheduledAt: day1, status: "CANCELLED" },
        ],
      });

      // StageTransitions: r1 reached C4 on day2
      await prisma.stageTransition.createMany({
        data: [
          { recordId: r1.id, fromStage: "MASTER", toStage: "D1", movedById: callerAId, transitionedAt: day1 },
          { recordId: r1.id, fromStage: "C3", toStage: "C4", movedById: callerAId, transitionedAt: day2 },
        ],
      });

      // DailyTarget: Caller A has D1 target = 4 on 2098-05-10, C4 target = 1 on 2098-05-11 -> total target 5
      await prisma.dailyTarget.createMany({
        data: [
          {
            callerId: callerAId,
            stage: "D1",
            targetDate: new Date("2098-05-10T00:00:00.000Z"),
            targetCount: 4,
            revision: 1,
            isActive: true,
            createdById: callerAId,
          },
          {
            callerId: callerAId,
            stage: "C4",
            targetDate: new Date("2098-05-11T00:00:00.000Z"),
            targetCount: 1,
            revision: 1,
            isActive: true,
            createdById: callerAId,
          },
        ],
      });
    }, 30_000);

    afterAll(async () => {
      if (recordIds.length > 0) {
        await prisma.$transaction(async (tx) => {
          await tx.masterRecord.updateMany({
            where: { id: { in: recordIds } },
            data: { activeAssignmentId: null, currentCallerId: null },
          });
          await tx.callerAssignment.updateMany({
            where: { recordId: { in: recordIds }, isActive: true },
            data: { isActive: false, unassignedAt: new Date() },
          });
        }, TX_OPTS);
        await prisma.masterRecord.deleteMany({ where: { id: { in: recordIds } } });
      }
      if (companyId) {
        await prisma.company.deleteMany({ where: { id: companyId } });
      }
      await prisma.dailyTarget.deleteMany({
        where: { callerId: { in: [callerAId, callerBId].filter(Boolean) } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: [callerAId, callerBId].filter(Boolean) } },
      });
      await prisma.$disconnect();
    }, 30_000);

    it("computes distinct Unique Worked, Connection Rate, Meetings, Target vs Actual, and Lead -> C4 accurately", async () => {
      const callerARes = await getMasterDashboardData({
        fromDate: "2098-05-10",
        toDate: "2098-05-11",
        callerId: callerAId,
      });

      // Assigned to Caller A = 2 (r1, r2)
      expect(callerARes.kpis.assignedRecords.total).toBe(2);
      // 3 activities across 2 distinct records (r1 twice, r2 once) -> Unique Worked MUST be 2
      expect(callerARes.kpis.uniqueWorked.count).toBe(2);
      expect(callerARes.kpis.uniqueWorked.totalActivities).toBe(3);
      // 2 connected out of 3 calls -> 66.7%
      expect(callerARes.kpis.connectionRate.connectedCalls).toBe(2);
      expect(callerARes.kpis.connectionRate.totalCalls).toBe(3);
      expect(callerARes.kpis.connectionRate.percentage).toBe(66.7);
      // Meetings excludes cancelled -> 1 completed
      expect(callerARes.kpis.meetings.total).toBe(1);
      expect(callerARes.kpis.meetings.completed).toBe(1);
      // Lead -> C4: 1 C4 of 2 Caller A leads -> 50%
      expect(callerARes.kpis.leadToC4.leadCount).toBe(2);
      expect(callerARes.kpis.leadToC4.c4Count).toBe(1);
      expect(callerARes.kpis.leadToC4.percentage).toBe(50);
      // Overall Completion: D1 actual (r1, r2 = 2) + C4 transition (r1 = 1) = 3 vs target (4 + 1 = 5) -> 60%
      expect(callerARes.kpis.overallCompletion.actual).toBe(3);
      expect(callerARes.kpis.overallCompletion.target).toBe(5);
      expect(callerARes.kpis.overallCompletion.percentage).toBe(60);

      // Date filtering: Day 1 only for Caller A (r1 & r2 worked = 2, calls = 2 (1 answered, 1 not answered = 50%), C4 = 0)
      const day1Only = await getMasterDashboardData({
        fromDate: "2098-05-10",
        toDate: "2098-05-10",
        callerId: callerAId,
      });
      expect(day1Only.kpis.connectionRate.totalCalls).toBe(2);
      expect(day1Only.kpis.connectionRate.percentage).toBe(50);
      expect(day1Only.kpis.leadToC4.c4Count).toBe(0);

      // Caller filtering: Caller B has 1 assigned, 1 unique worked, 0% connection
      const callerBRes = await getMasterDashboardData({
        fromDate: "2098-05-10",
        toDate: "2098-05-11",
        callerId: callerBId,
      });
      expect(callerBRes.kpis.assignedRecords.total).toBe(1);
      expect(callerBRes.kpis.uniqueWorked.count).toBe(1);
      expect(callerBRes.kpis.connectionRate.percentage).toBe(0);

      // Empty date range returns clean zeros without errors
      const emptyRes = await getMasterDashboardData({
        fromDate: "2097-01-01",
        toDate: "2097-01-02",
        callerId: callerAId,
      });
      expect(emptyRes.kpis.uniqueWorked.count).toBe(0);
      expect(emptyRes.kpis.connectionRate.percentage).toBe(0);
      expect(emptyRes.kpis.overallCompletion.percentage).toBe(0);
    });
  },
);
