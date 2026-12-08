import bcrypt from "bcrypt";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

process.env.NODE_ENV = "test";
process.env.PORT = "4002";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/aim_test?sslmode=require";
process.env.DIRECT_URL = "postgresql://test:test@localhost:5432/aim_test?sslmode=require";
process.env.AUTH_SESSION_SECRET = "test_secret_key_for_vitest_at_least_32_characters_long";
process.env.AUTH_COOKIE_NAME = "aim_session";
process.env.AUTH_SESSION_TTL_HOURS = "12";
process.env.BCRYPT_SALT_ROUNDS = "4";
process.env.COOKIE_SECURE = "false";
process.env.COOKIE_SAME_SITE = "lax";

const state = {
  passwordHash: "",
  sessions: new Map<string, { id: string; userId: string; activeRoleId: string; tokenHash: string; expiresAt: Date; revokedAt: Date | null }>(),
  hasDashboardPermission: true,
};

const adminRole = {
  id: "role_admin",
  code: "OPERATIONS_ADMIN",
  name: "Operations Admin",
  description: null,
  isSystem: true,
  isActive: true,
  get rolePermissions() {
    return state.hasDashboardPermission
      ? [{ permission: { id: "p1", code: "dashboard:read", resource: "dashboard", action: "read", description: null } }]
      : [];
  },
};

const testUser = {
  id: "user_1",
  email: "admin@fundsroom.in",
  fullName: "FundsRoom Operations Admin",
  designation: "Operations Lead",
  phone: null,
  isActive: true,
  mustChangePassword: false,
  get passwordHash() {
    return state.passwordHash;
  },
  userRoles: [{ userId: "user_1", roleId: adminRole.id, isDefault: true, assignedAt: new Date(), role: adminRole }],
};

const mockDashboardData = {
  filters: { fromDate: "2026-12-01", toDate: "2026-12-02", callerId: null },
  callers: [{ id: "user_1", fullName: "Caller One", designation: "Executive" }],
  kpis: {
    overallCompletion: { actual: 10, target: 20, percentage: 50 },
    assignedRecords: {
      total: 12,
      byStage: { MASTER: 2, D1: 4, C1: 3, C2: 2, C3: 1, C4: 0 },
    },
    uniqueWorked: { count: 6, totalActivities: 14 },
    connectionRate: { connectedCalls: 5, totalCalls: 10, percentage: 50 },
    meetings: { total: 3, completed: 1, scheduled: 2 },
    leadToC4: { leadCount: 10, c4Count: 1, percentage: 10 },
  },
  stageBreakdown: [],
  callerPerformance: [],
  dailyTrend: [],
  metricDefinitions: {},
};

const getMasterDashboardSpy = vi.fn(async () => mockDashboardData);

const mockPrisma: Record<string, unknown> = {
  $queryRaw: vi.fn(async () => []),
  user: {
    findUnique: vi.fn(async () => ({ ...testUser, passwordHash: state.passwordHash })),
    update: vi.fn(async () => testUser),
  },
  session: {
    create: vi.fn(async ({ data }: { data: { userId: string; activeRoleId: string; tokenHash: string; expiresAt: Date } }) => {
      const s = { id: "sess_1", ...data, revokedAt: null };
      state.sessions.set(data.tokenHash, s);
      return s;
    }),
    findUnique: vi.fn(async ({ where }: { where: { tokenHash: string } }) => {
      const s = state.sessions.get(where.tokenHash);
      if (!s) return null;
      return { ...s, user: testUser, activeRole: adminRole };
    }),
    update: vi.fn(async () => undefined),
  },
  auditLog: {
    create: vi.fn(async () => ({ id: "audit_1" })),
  },
};
mockPrisma.$transaction = vi.fn(async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma));

vi.mock("../src/config/prisma.js", () => ({
  prisma: mockPrisma,
  checkDatabaseHealth: async () => ({ connected: true, latencyMs: 1 }),
}));

vi.mock("../src/modules/dashboard/dashboard.service.js", () => ({
  getMasterDashboardData: getMasterDashboardSpy,
}));

const { createApp } = await import("../src/app.js");

describe("Module 1 — Master Dashboard API", () => {
  const app = createApp();

  beforeAll(async () => {
    state.passwordHash = await bcrypt.hash("ChangeMe!2026", 4);
  });

  beforeEach(() => {
    state.sessions.clear();
    state.hasDashboardPermission = true;
    getMasterDashboardSpy.mockClear();
  });

  it("rejects unauthenticated requests to /api/v1/dashboard/master", async () => {
    const res = await request(app).get("/api/v1/dashboard/master");
    expect(res.status).toBe(401);
  });

  it("validates query parameters (rejects invalid date format and fromDate > toDate)", async () => {
    const agent = request.agent(app);
    await agent.post("/api/v1/auth/login").send({ email: "admin@fundsroom.in", password: "ChangeMe!2026" });

    const badFormat = await agent.get("/api/v1/dashboard/master?fromDate=invalid");
    expect(badFormat.status).toBe(422);

    const invertedRange = await agent.get(
      "/api/v1/dashboard/master?fromDate=2026-12-10&toDate=2026-12-01",
    );
    expect(invertedRange.status).toBe(422);
  });

  it("enforces dashboard:read permission and forwards parsed filters", async () => {
    const agent = request.agent(app);
    await agent.post("/api/v1/auth/login").send({ email: "admin@fundsroom.in", password: "ChangeMe!2026" });

    const okRes = await agent.get(
      "/api/v1/dashboard/master?fromDate=2026-12-01&toDate=2026-12-02&callerId=caller_99",
    );
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.kpis.uniqueWorked.count).toBe(6);
    expect(getMasterDashboardSpy).toHaveBeenCalledWith({
      fromDate: "2026-12-01",
      toDate: "2026-12-02",
      callerId: "caller_99",
    });

    state.hasDashboardPermission = false;
    const forbiddenRes = await agent.get("/api/v1/dashboard/master");
    expect(forbiddenRes.status).toBe(403);
  });
});
