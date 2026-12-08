import bcrypt from "bcrypt";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// Configure test env before importing app/env modules
process.env.NODE_ENV = "test";
process.env.PORT = "4001";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/aim_test?sslmode=require";
process.env.DIRECT_URL = "postgresql://test:test@localhost:5432/aim_test?sslmode=require";
process.env.AUTH_SESSION_SECRET = "test_secret_key_for_vitest_at_least_32_characters_long";
process.env.AUTH_COOKIE_NAME = "aim_session";
process.env.AUTH_SESSION_TTL_HOURS = "12";
process.env.BCRYPT_SALT_ROUNDS = "4";
process.env.COOKIE_SECURE = "false";
process.env.COOKIE_SAME_SITE = "lax";

interface MemSession {
  id: string;
  userId: string;
  activeRoleId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  lastSeenAt: Date;
}

const state = {
  dbConnected: true,
  passwordHash: "",
  sessions: new Map<string, MemSession>(),
  auditLogs: [] as Array<Record<string, unknown>>,
};

const roles = {
  admin: {
    id: "role_admin",
    code: "OPERATIONS_ADMIN",
    name: "Operations Admin",
    description: "Full operations access",
    isSystem: true,
    isActive: true,
    rolePermissions: [
      { permission: { id: "p1", code: "dashboard:read", resource: "dashboard", action: "read", description: null } },
      { permission: { id: "p2", code: "roles:read", resource: "roles", action: "read", description: null } },
      { permission: { id: "p3", code: "users:read", resource: "users", action: "read", description: null } },
    ],
  },
  caller: {
    id: "role_caller",
    code: "CALLER_EXECUTIVE",
    name: "Caller Executive",
    description: "Caller stage access",
    isSystem: true,
    isActive: true,
    rolePermissions: [
      { permission: { id: "p1", code: "dashboard:read", resource: "dashboard", action: "read", description: null } },
    ],
  },
  unassigned: {
    id: "role_other",
    code: "OTHER_ROLE",
    name: "Other Role",
    description: "Not assigned",
    isSystem: false,
    isActive: true,
    rolePermissions: [],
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
  userRoles: [
    { userId: "user_1", roleId: roles.admin.id, isDefault: true, assignedAt: new Date(), role: roles.admin },
    { userId: "user_1", roleId: roles.caller.id, isDefault: false, assignedAt: new Date(), role: roles.caller },
  ],
};

const mockPrisma: Record<string, unknown> = {
  $queryRaw: vi.fn(async () => {
    if (!state.dbConnected) {
      throw new Error("Connection refused");
    }
    return [{ "?column?": 1 }];
  }),
  $disconnect: vi.fn(async () => undefined),
  user: {
    findUnique: vi.fn(async ({ where }: { where: { email?: string; id?: string } }) => {
      if (where.email === testUser.email || where.id === testUser.id) {
        return { ...testUser, passwordHash: state.passwordHash };
      }
      return null;
    }),
    update: vi.fn(async ({ data }: { data: { passwordHash?: string; mustChangePassword?: boolean } }) => {
      if (data.passwordHash) {
        state.passwordHash = data.passwordHash;
      }
      if (data.mustChangePassword !== undefined) {
        testUser.mustChangePassword = data.mustChangePassword;
      }
      return testUser;
    }),
    findMany: vi.fn(async () => [testUser]),
  },
  userRole: {
    findMany: vi.fn(async ({ where }: { where: { userId: string } }) => {
      if (where.userId === testUser.id) {
        return testUser.userRoles;
      }
      return [];
    }),
  },
  role: {
    findMany: vi.fn(async () => [roles.admin, roles.caller]),
  },
  session: {
    create: vi.fn(async ({ data }: { data: Omit<MemSession, "id" | "revokedAt" | "lastSeenAt"> }) => {
      const created: MemSession = {
        id: `sess_${state.sessions.size + 1}`,
        userId: data.userId,
        activeRoleId: data.activeRoleId,
        tokenHash: data.tokenHash,
        expiresAt: data.expiresAt,
        revokedAt: null,
        lastSeenAt: new Date(),
      };
      state.sessions.set(created.tokenHash, created);
      return created;
    }),
    findUnique: vi.fn(async ({ where }: { where: { tokenHash: string } }) => {
      const found = state.sessions.get(where.tokenHash);
      if (!found) return null;
      const activeRole =
        found.activeRoleId === roles.admin.id ? roles.admin : roles.caller;
      return {
        ...found,
        user: { ...testUser, passwordHash: state.passwordHash },
        activeRole,
      };
    }),
    update: vi.fn(async ({ where, data }: { where: { id: string }; data: Partial<MemSession> }) => {
      for (const session of state.sessions.values()) {
        if (session.id === where.id) {
          Object.assign(session, data);
          return session;
        }
      }
      return null;
    }),
    updateMany: vi.fn(async () => ({ count: 0 })),
  },
  auditLog: {
    create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
      state.auditLogs.push(data);
      return { id: `audit_${state.auditLogs.length}`, ...data };
    }),
  },
};
mockPrisma.$transaction = vi.fn(async (cb: (tx: typeof mockPrisma) => Promise<unknown>) =>
  cb(mockPrisma),
);

vi.mock("../src/config/prisma.js", () => ({
  prisma: mockPrisma,
  checkDatabaseHealth: async () => {
    if (!state.dbConnected) {
      return { connected: false, latencyMs: 1.5, error: "Connection refused" };
    }
    return { connected: true, latencyMs: 1.2 };
  },
}));

const { createApp } = await import("../src/app.js");

describe("Phase 1 Backend API — Health, Auth, RBAC & Profile Switching", () => {
  const app = createApp();

  beforeAll(async () => {
    state.passwordHash = await bcrypt.hash("ChangeMe!2026", 4);
  });

  beforeEach(() => {
    state.dbConnected = true;
    state.sessions.clear();
    state.auditLogs.length = 0;
  });

  it("GET /api/health returns 200 when database is connected and 503 when disconnected", async () => {
    const okRes = await request(app).get("/api/health");
    expect(okRes.status).toBe(200);
    expect(okRes.body.status).toBe("ok");
    expect(okRes.body.database.connected).toBe(true);

    state.dbConnected = false;
    const degradedRes = await request(app).get("/api/health");
    expect(degradedRes.status).toBe(503);
    expect(degradedRes.body.status).toBe("degraded");
    expect(degradedRes.body.database.connected).toBe(false);
  });

  it("blocks unauthenticated access to protected routes", async () => {
    const res = await request(app).get("/api/v1/system/status");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("validates login payload and rejects invalid credentials", async () => {
    const validationRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "not-an-email", password: "" });
    expect(validationRes.status).toBe(422);
    expect(validationRes.body.error.code).toBe("VALIDATION_ERROR");

    const badPassRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "admin@fundsroom.in", password: "wrong-password" });
    expect(badPassRes.status).toBe(401);
    expect(badPassRes.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("supports full login -> /me -> switch-profile -> RBAC enforcement -> logout lifecycle", async () => {
    const agent = request.agent(app);

    // 1. Login
    const loginRes = await agent
      .post("/api/v1/auth/login")
      .send({ email: "admin@fundsroom.in", password: "ChangeMe!2026" });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.success).toBe(true);
    expect(loginRes.body.data.activeRole.code).toBe("OPERATIONS_ADMIN");
    expect(loginRes.headers["set-cookie"]?.[0]).toContain("HttpOnly");

    // 2. Protected route & RBAC allowed under OPERATIONS_ADMIN
    const rolesRes = await agent.get("/api/v1/users/roles");
    expect(rolesRes.status).toBe(200);

    // 3. Reject switching to unassigned role
    const forbiddenSwitch = await agent
      .post("/api/v1/auth/switch-profile")
      .send({ roleId: roles.unassigned.id });
    expect(forbiddenSwitch.status).toBe(403);

    // 4. Switch to assigned CALLER_EXECUTIVE profile
    const switchRes = await agent
      .post("/api/v1/auth/switch-profile")
      .send({ roleId: roles.caller.id });
    expect(switchRes.status).toBe(200);
    expect(switchRes.body.data.activeRole.code).toBe("CALLER_EXECUTIVE");

    // 5. Verify /me reflects switched profile & backend RBAC now blocks roles:read
    const meRes = await agent.get("/api/v1/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.activeRole.code).toBe("CALLER_EXECUTIVE");

    const blockedRolesRes = await agent.get("/api/v1/users/roles");
    expect(blockedRolesRes.status).toBe(403);
    expect(blockedRolesRes.body.error.code).toBe("FORBIDDEN");

    // 6. Logout revokes session
    const logoutRes = await agent.post("/api/v1/auth/logout");
    expect(logoutRes.status).toBe(200);

    const afterLogoutMe = await agent.get("/api/v1/auth/me");
    expect(afterLogoutMe.status).toBe(401);

    // 7. Audit logs recorded LOGIN, PROFILE_SWITCHED, and LOGOUT
    expect(state.auditLogs.map((a) => a.action)).toEqual([
      "USER_LOGIN",
      "PROFILE_SWITCHED",
      "USER_LOGOUT",
    ]);
  });

  it("changes password securely, clears mustChangePassword, and records PASSWORD_CHANGED audit", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/v1/auth/login")
      .send({ email: "admin@fundsroom.in", password: "ChangeMe!2026" });

    const badChange = await agent
      .post("/api/v1/auth/change-password")
      .send({ currentPassword: "wrong", newPassword: "NewStrongPassword!2026" });
    expect(badChange.status).toBe(400);

    const changeRes = await agent
      .post("/api/v1/auth/change-password")
      .send({ currentPassword: "ChangeMe!2026", newPassword: "NewStrongPassword!2026" });
    expect(changeRes.status).toBe(200);
    expect(changeRes.body.data.mustChangePassword).toBe(false);
    expect(state.auditLogs.some((a) => a.action === "PASSWORD_CHANGED")).toBe(true);
  });
});
