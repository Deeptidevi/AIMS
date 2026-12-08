import bcrypt from "bcrypt";
import { getEnv } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import type { AuthenticatedContext } from "../../types/auth.js";
import { recordAuditLog } from "../../utils/audit.js";
import { generateSessionToken, hashSessionToken } from "../../utils/crypto.js";
import { BadRequestError, ForbiddenError, UnauthorizedError } from "../../utils/errors.js";
import type { ChangePasswordInput, LoginInput, SwitchProfileInput } from "./auth.validator.js";

const AUTH_TX_OPTS = { maxWait: 10_000, timeout: 15_000 };

export interface RequestMeta {
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string;
}

export async function loginWithEmail(input: LoginInput, meta: RequestMeta) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: {
      userRoles: {
        where: { role: { isActive: true } },
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: true },
              },
            },
          },
        },
        orderBy: [{ isDefault: "desc" }, { assignedAt: "asc" }],
      },
    },
  });

  if (!user) {
    throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS");
  }

  if (!user.isActive) {
    throw new UnauthorizedError("User account is inactive", "USER_INACTIVE");
  }

  const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordValid) {
    throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS");
  }

  if (user.userRoles.length === 0) {
    throw new ForbiddenError("No active profile roles assigned to this user");
  }

  const selectedUserRole = input.roleCode
    ? user.userRoles.find((ur) => ur.role.code === input.roleCode)
    : user.userRoles[0];

  if (!selectedUserRole) {
    throw new ForbiddenError("Requested profile role is not assigned to this user");
  }

  const env = getEnv();
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + env.AUTH_SESSION_TTL_HOURS * 60 * 60 * 1000);

  const session = await prisma.$transaction(async (tx) => {
    const createdSession = await tx.session.create({
      data: {
        userId: user.id,
        activeRoleId: selectedUserRole.roleId,
        tokenHash,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        expiresAt,
      },
    });

    await tx.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await recordAuditLog(tx, {
      actorId: user.id,
      activeRoleId: selectedUserRole.roleId,
      entityType: "Session",
      entityId: createdSession.id,
      action: "USER_LOGIN",
      afterJson: {
        roleCode: selectedUserRole.role.code,
        expiresAt: expiresAt.toISOString(),
      },
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });

    return createdSession;
  }, AUTH_TX_OPTS);

  return {
    rawToken,
    expiresAt: session.expiresAt,
    profile: {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        designation: user.designation,
        phone: user.phone,
        isActive: user.isActive,
        mustChangePassword: user.mustChangePassword,
      },
      activeRole: {
        id: selectedUserRole.role.id,
        code: selectedUserRole.role.code,
        name: selectedUserRole.role.name,
        description: selectedUserRole.role.description,
      },
      availableRoles: user.userRoles.map((ur) => ({
        id: ur.role.id,
        code: ur.role.code,
        name: ur.role.name,
        description: ur.role.description,
        isDefault: ur.isDefault,
      })),
      permissions: selectedUserRole.role.rolePermissions.map((rp) => ({
        code: rp.permission.code,
        resource: rp.permission.resource,
        action: rp.permission.action,
      })),
    },
  };
}

export async function logoutSession(auth: AuthenticatedContext, meta: RequestMeta) {
  await prisma.$transaction(async (tx) => {
    await tx.session.update({
      where: { id: auth.sessionId },
      data: { revokedAt: new Date() },
    });

    await recordAuditLog(tx, {
      actorId: auth.user.id,
      activeRoleId: auth.activeRole.id,
      entityType: "Session",
      entityId: auth.sessionId,
      action: "USER_LOGOUT",
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });
  }, AUTH_TX_OPTS);
}

export async function switchActiveProfile(
  auth: AuthenticatedContext,
  input: SwitchProfileInput,
  meta: RequestMeta,
) {
  const userRoles = await prisma.userRole.findMany({
    where: {
      userId: auth.user.id,
      role: { isActive: true },
    },
    include: {
      role: {
        include: {
          rolePermissions: {
            include: { permission: true },
          },
        },
      },
    },
  });

  const targetUserRole = userRoles.find((ur) =>
    input.roleId ? ur.roleId === input.roleId : ur.role.code === input.roleCode,
  );

  if (!targetUserRole) {
    throw new ForbiddenError("You are not authorized to switch to the requested profile");
  }

  if (targetUserRole.roleId !== auth.activeRole.id) {
    await prisma.$transaction(async (tx) => {
      await tx.session.update({
        where: { id: auth.sessionId },
        data: { activeRoleId: targetUserRole.roleId },
      });

      await recordAuditLog(tx, {
        actorId: auth.user.id,
        activeRoleId: targetUserRole.roleId,
        entityType: "Session",
        entityId: auth.sessionId,
        action: "PROFILE_SWITCHED",
        beforeJson: {
          roleId: auth.activeRole.id,
          roleCode: auth.activeRole.code,
        },
        afterJson: {
          roleId: targetUserRole.role.id,
          roleCode: targetUserRole.role.code,
        },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        requestId: meta.requestId,
      });
    }, AUTH_TX_OPTS);
  }

  return {
    user: auth.user,
    activeRole: {
      id: targetUserRole.role.id,
      code: targetUserRole.role.code,
      name: targetUserRole.role.name,
      description: targetUserRole.role.description,
    },
    availableRoles: userRoles.map((ur) => ({
      id: ur.role.id,
      code: ur.role.code,
      name: ur.role.name,
      description: ur.role.description,
      isDefault: ur.isDefault,
    })),
    permissions: targetUserRole.role.rolePermissions.map((rp) => ({
      code: rp.permission.code,
      resource: rp.permission.resource,
      action: rp.permission.action,
    })),
  };
}

export async function changeUserPassword(
  auth: AuthenticatedContext,
  input: ChangePasswordInput,
  meta: RequestMeta,
) {
  const user = await prisma.user.findUnique({
    where: { id: auth.user.id },
  });

  if (!user || !user.isActive) {
    throw new UnauthorizedError("User account is inactive", "USER_INACTIVE");
  }

  const currentValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!currentValid) {
    throw new BadRequestError("Current password is incorrect");
  }

  const env = getEnv();
  const nextHash = await bcrypt.hash(input.newPassword, env.BCRYPT_SALT_ROUNDS);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        passwordHash: nextHash,
        mustChangePassword: false,
      },
    });

    await tx.session.updateMany({
      where: {
        userId: user.id,
        id: { not: auth.sessionId },
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    await recordAuditLog(tx, {
      actorId: user.id,
      activeRoleId: auth.activeRole.id,
      entityType: "User",
      entityId: user.id,
      action: "PASSWORD_CHANGED",
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      requestId: meta.requestId,
    });
  }, AUTH_TX_OPTS);

  return {
    mustChangePassword: false,
  };
}
