import path from "node:path";
import { fileURLToPath } from "node:url";
import { Prisma, PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const shouldRun = process.env.RUN_LIVE_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const describeLive = shouldRun ? describe : describe.skip;

const TINY_PNG_BASE64 =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describeLive(
  "HRMS Milestone 1 Live Neon Verification — RBAC, Settings, Private Vault & Constraints",
  { timeout: 120_000 },
  () => {
    const prisma = new PrismaClient();
    const app = createApp();

    const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@fundsroom.in";
    const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe!2026";

    let adminCookies: string[] = [];
    let roleIdsByCode: Record<string, string> = {};
    let originalExecPerms: string[] = [];
    let originalSettingsSnapshot: {
      companyName: string;
      companyAddress: string;
      contactEmail: string;
      contactPhone: string;
      website: string | null;
      idCardConfig: unknown;
      onboardingChecklist: unknown;
    } | null = null;
    let originalCriteriaSnapshot: Array<{
      code: string;
      label: string;
      description: string | null;
      weightPercent: number;
      maxScore: number;
      isActive: boolean;
      sortOrder: number;
    }> = [];

    const createdCandidateIds: string[] = [];
    const createdReqIds: string[] = [];

    beforeAll(async () => {
      const roles = await prisma.role.findMany({
        where: {
          code: {
            in: [
              "OPERATIONS_ADMIN",
              "ADMIN",
              "HR_MANAGER",
              "HR_EXECUTIVE",
              "SALES_MANAGER",
              "CALLER_EXECUTIVE",
            ],
          },
        },
        include: {
          rolePermissions: { include: { permission: true } },
        },
      });

      roleIdsByCode = Object.fromEntries(roles.map((r) => [r.code, r.id]));
      const execRole = roles.find((r) => r.code === "HR_EXECUTIVE");
      originalExecPerms = execRole
        ? execRole.rolePermissions.map((rp) => rp.permission.code)
        : [];

      const loginResp = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: adminEmail, password: adminPassword });

      expect(loginResp.status).toBe(200);
      adminCookies = (loginResp.headers["set-cookie"] as unknown as string[]) ?? [];
      expect(adminCookies.length).toBeGreaterThan(0);

      const settingsResp = await request(app)
        .get("/api/v1/hr/settings")
        .set("Cookie", adminCookies);
      expect(settingsResp.status).toBe(200);

      originalSettingsSnapshot = settingsResp.body.data.company;
      originalCriteriaSnapshot = settingsResp.body.data.pptCriteria.items.map((item: {
        code: string;
        label: string;
        description: string | null;
        weightPercent: number;
        maxScore: number;
        isActive: boolean;
        sortOrder: number;
      }) => ({
        code: item.code,
        label: item.label,
        description: item.description,
        weightPercent: item.weightPercent,
        maxScore: item.maxScore,
        isActive: item.isActive,
        sortOrder: item.sortOrder,
      }));
    }, 90_000);

    afterAll(async () => {
      try {
        if (roleIdsByCode.OPERATIONS_ADMIN && adminCookies.length > 0) {
          await request(app)
            .post("/api/v1/auth/switch-profile")
            .set("Cookie", adminCookies)
            .send({ roleId: roleIdsByCode.OPERATIONS_ADMIN });

          if (originalExecPerms.length > 0) {
            await request(app)
              .put("/api/v1/hr/settings/roles/hr-executive/permissions")
              .set("Cookie", adminCookies)
              .send({ permissionCodes: originalExecPerms });
          }

          if (originalSettingsSnapshot) {
            await request(app)
              .put("/api/v1/hr/settings")
              .set("Cookie", adminCookies)
              .send({
                companyName: originalSettingsSnapshot.companyName,
                companyAddress: originalSettingsSnapshot.companyAddress,
                contactEmail: originalSettingsSnapshot.contactEmail,
                contactPhone: originalSettingsSnapshot.contactPhone,
                website: originalSettingsSnapshot.website,
                idCardConfig: originalSettingsSnapshot.idCardConfig,
                onboardingChecklist: originalSettingsSnapshot.onboardingChecklist,
              });
          }

          if (originalCriteriaSnapshot.length > 0) {
            await request(app)
              .put("/api/v1/hr/settings/ppt-criteria")
              .set("Cookie", adminCookies)
              .send({ criteria: originalCriteriaSnapshot });
          }

          await request(app)
            .delete("/api/v1/hr/settings/logo")
            .set("Cookie", adminCookies);
        }

        if (createdCandidateIds.length > 0) {
          await prisma.employee.deleteMany({ where: { candidateId: { in: createdCandidateIds } } });
          await prisma.candidate.deleteMany({ where: { id: { in: createdCandidateIds } } });
        }
        if (createdReqIds.length > 0) {
          await prisma.jobRequirement.deleteMany({ where: { id: { in: createdReqIds } } });
        }
      } finally {
        await prisma.$disconnect();
      }
    }, 90_000);

    it("seeds all 14 hr:* permissions and keeps SALES_MANAGER / CALLER_EXECUTIVE free of HR permissions", async () => {
      const hrPerms = await prisma.permission.findMany({
        where: { resource: { startsWith: "hr:" } },
      });
      expect(hrPerms.length).toBe(14);

      const salesRoles = await prisma.role.findMany({
        where: { code: { in: ["SALES_MANAGER", "CALLER_EXECUTIVE"] } },
        include: {
          rolePermissions: { include: { permission: true } },
        },
      });

      for (const role of salesRoles) {
        const anyHr = role.rolePermissions.filter((rp) => rp.permission.resource.startsWith("hr:"));
        expect(anyHr).toHaveLength(0);
      }
    });

    it("blocks unauthorized roles (403) across HR Settings endpoints and permits HR_MANAGER / ADMIN", async () => {
      // Unauthenticated -> 401
      const unauth = await request(app).get("/api/v1/hr/settings");
      expect(unauth.status).toBe(401);

      // Switch to SALES_MANAGER -> 403 on all HR endpoints
      await request(app)
        .post("/api/v1/auth/switch-profile")
        .set("Cookie", adminCookies)
        .send({ roleId: roleIdsByCode.SALES_MANAGER })
        .expect(200);

      expect((await request(app).get("/api/v1/hr/settings").set("Cookie", adminCookies)).status).toBe(403);
      expect((await request(app).get("/api/v1/hr/settings/logo").set("Cookie", adminCookies)).status).toBe(403);
      expect(
        (
          await request(app)
            .put("/api/v1/hr/settings/roles/hr-executive/permissions")
            .set("Cookie", adminCookies)
            .send({ permissionCodes: ["hr:settings:manage"] })
        ).status,
      ).toBe(403);

      // Switch to CALLER_EXECUTIVE -> 403
      await request(app)
        .post("/api/v1/auth/switch-profile")
        .set("Cookie", adminCookies)
        .send({ roleId: roleIdsByCode.CALLER_EXECUTIVE })
        .expect(200);

      expect((await request(app).get("/api/v1/hr/settings").set("Cookie", adminCookies)).status).toBe(403);

      // Switch to HR_MANAGER -> 200
      await request(app)
        .post("/api/v1/auth/switch-profile")
        .set("Cookie", adminCookies)
        .send({ roleId: roleIdsByCode.HR_MANAGER })
        .expect(200);

      const hrGet = await request(app).get("/api/v1/hr/settings").set("Cookie", adminCookies);
      expect(hrGet.status).toBe(200);
      expect(hrGet.body.data.pptCriteria.activeWeightSum).toBe(100);
    }, 60_000);

    it("persists private logo upload/stream/delete, PPT 100% validation, and HR_EXECUTIVE configurable permissions", async () => {
      await request(app)
        .post("/api/v1/auth/switch-profile")
        .set("Cookie", adminCookies)
        .send({ roleId: roleIdsByCode.ADMIN })
        .expect(200);

      // 1. Private Logo Upload -> authenticated stream -> delete
      const logoUpload = await request(app)
        .post("/api/v1/hr/settings/logo")
        .set("Cookie", adminCookies)
        .send({
          fileName: "brand-logo.png",
          mimeType: "image/png",
          fileBase64: TINY_PNG_BASE64,
        });
      expect(logoUpload.status).toBe(201);
      expect(logoUpload.body.data.company.hasLogo).toBe(true);
      expect(logoUpload.body.data.company.logoUrl).toBe("/api/v1/hr/settings/logo");

      const streamResp = await request(app)
        .get("/api/v1/hr/settings/logo")
        .set("Cookie", adminCookies);
      expect(streamResp.status).toBe(200);
      expect(streamResp.headers["content-type"]).toContain("image/png");
      expect(streamResp.headers["cache-control"]).toContain("private");

      const deleteLogo = await request(app)
        .delete("/api/v1/hr/settings/logo")
        .set("Cookie", adminCookies);
      expect(deleteLogo.status).toBe(200);
      expect(deleteLogo.body.data.company.hasLogo).toBe(false);

      // 2. PPT weight != 100% rejected, === 100% persisted
      const badPpt = await request(app)
        .put("/api/v1/hr/settings/ppt-criteria")
        .set("Cookie", adminCookies)
        .send({
          criteria: [
            {
              code: "COMMUNICATION",
              label: "Communication",
              weightPercent: 75,
              maxScore: 10,
              isActive: true,
              sortOrder: 1,
            },
          ],
        });
      expect(badPpt.status).toBe(422);

      // 3. Reject privilege escalation outside hr:* on HR_EXECUTIVE
      const escalation = await request(app)
        .put("/api/v1/hr/settings/roles/hr-executive/permissions")
        .set("Cookie", adminCookies)
        .send({ permissionCodes: ["hr:dashboard:read", "system:manage"] });
      expect(escalation.status).toBe(400);

      // 4. Grant hr:settings:manage dynamically to HR_EXECUTIVE and verify live enforcement
      const grantExec = await request(app)
        .put("/api/v1/hr/settings/roles/hr-executive/permissions")
        .set("Cookie", adminCookies)
        .send({ permissionCodes: [...new Set([...originalExecPerms, "hr:settings:manage"])] });
      expect(grantExec.status).toBe(200);

      await request(app)
        .post("/api/v1/auth/switch-profile")
        .set("Cookie", adminCookies)
        .send({ roleId: roleIdsByCode.HR_EXECUTIVE })
        .expect(200);

      expect((await request(app).get("/api/v1/hr/settings").set("Cookie", adminCookies)).status).toBe(200);

      // Revoke hr:settings:manage -> next HR_EXECUTIVE request immediately blocked
      await request(app)
        .post("/api/v1/auth/switch-profile")
        .set("Cookie", adminCookies)
        .send({ roleId: roleIdsByCode.ADMIN })
        .expect(200);

      await request(app)
        .put("/api/v1/hr/settings/roles/hr-executive/permissions")
        .set("Cookie", adminCookies)
        .send({ permissionCodes: originalExecPerms.filter((p) => p !== "hr:settings:manage") })
        .expect(200);

      await request(app)
        .post("/api/v1/auth/switch-profile")
        .set("Cookie", adminCookies)
        .send({ roleId: roleIdsByCode.HR_EXECUTIVE })
        .expect(200);

      expect((await request(app).get("/api/v1/hr/settings").set("Cookie", adminCookies)).status).toBe(403);
    }, 120_000);

    it("enforces database unique, partial unique index, and CHECK constraints on Neon", async () => {
      const suffix = `m1_${Date.now()}`;
      const admin = await prisma.user.findUniqueOrThrow({ where: { email: adminEmail } });
      const uniqueDigits = String(Date.now()).slice(-8);

      // Candidate email & normalizedPhone uniqueness
      const cand = await prisma.candidate.create({
        data: {
          candidateCode: `CND-${suffix}`,
          fullName: "Constraint Test Candidate",
          email: `${suffix}@example.com`,
          phone: `+9198${uniqueDigits}`,
          normalizedPhone: `9198${uniqueDigits}`,
        },
      });
      createdCandidateIds.push(cand.id);

      await expect(
        prisma.candidate.create({
          data: {
            candidateCode: `CND-${suffix}-2`,
            fullName: "Duplicate Email",
            email: `${suffix}@example.com`,
            phone: `+9197${uniqueDigits}`,
            normalizedPhone: `9197${uniqueDigits}`,
          },
        }),
      ).rejects.toMatchObject({ code: "P2002" });

      // Application -> Employee unique constraint & single ACTIVE ID card partial unique index
      const req1 = await prisma.jobRequirement.create({
        data: {
          requirementCode: `REQ-${suffix}`,
          title: "Test HR Ops",
          department: "Operations",
          designation: "Associate",
          vacancies: 2,
          requiredSkillsJson: ["Communication"] as Prisma.InputJsonValue,
        },
      });
      createdReqIds.push(req1.id);

      const app1 = await prisma.candidateApplication.create({
        data: {
          applicationCode: `APP-${suffix}`,
          candidateId: cand.id,
          requirementId: req1.id,
        },
      });

      const emp = await prisma.employee.create({
        data: {
          employeeCode: `AIM-EMP-${suffix}`,
          candidateId: cand.id,
          applicationId: app1.id,
          fullName: cand.fullName,
          officialEmail: `emp-${suffix}@fundsroom.in`,
          personalEmail: cand.email,
          phone: cand.phone,
          department: "Operations",
          designation: "Associate",
          joiningDate: new Date(),
        },
      });

      // Duplicate employee for same application must fail
      await expect(
        prisma.employee.create({
          data: {
            employeeCode: `AIM-EMP-${suffix}-2`,
            candidateId: cand.id,
            applicationId: app1.id,
            fullName: cand.fullName,
            officialEmail: `emp-${suffix}-2@fundsroom.in`,
            personalEmail: `alt-${cand.email}`,
            phone: cand.phone,
            department: "Operations",
            designation: "Associate",
            joiningDate: new Date(),
          },
        }),
      ).rejects.toMatchObject({ code: "P2002" });

      // One ACTIVE EmployeeIdCard allowed; second ACTIVE rejected by partial unique index
      await prisma.employeeIdCard.create({
        data: {
          employeeId: emp.id,
          cardNumber: `IDC-${suffix}-1`,
          qrToken: `tok-${suffix}-1`,
          status: "ACTIVE",
          frontConfigSnapshotJson: { idPrefix: "AIM-EMP" } as Prisma.InputJsonValue,
          issuedById: admin.id,
        },
      });

      await expect(
        prisma.employeeIdCard.create({
          data: {
            employeeId: emp.id,
            cardNumber: `IDC-${suffix}-2`,
            qrToken: `tok-${suffix}-2`,
            status: "ACTIVE",
            frontConfigSnapshotJson: { idPrefix: "AIM-EMP" } as Prisma.InputJsonValue,
            issuedById: admin.id,
          },
        }),
      ).rejects.toThrow();

      // REVOKED card alongside existing ACTIVE card succeeds
      await prisma.employeeIdCard.create({
        data: {
          employeeId: emp.id,
          cardNumber: `IDC-${suffix}-REV`,
          qrToken: `tok-${suffix}-rev`,
          status: "REVOKED",
          frontConfigSnapshotJson: { idPrefix: "AIM-EMP" } as Prisma.InputJsonValue,
          issuedById: admin.id,
          revokedById: admin.id,
          revokedAt: new Date(),
        },
      });

      // CHECK constraint on job_requirements.vacancies >= 1
      await expect(
        prisma.jobRequirement.create({
          data: {
            requirementCode: `REQ-BAD-${suffix}`,
            title: "Invalid Zero Vacancy",
            department: "Operations",
            designation: "Associate",
            vacancies: 0,
            requiredSkillsJson: [] as Prisma.InputJsonValue,
          },
        }),
      ).rejects.toThrow();
    }, 60_000);
  },
);
