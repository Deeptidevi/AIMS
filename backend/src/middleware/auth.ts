import type { NextFunction, Request, Response } from "express";
import { getEnv } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { hashSessionToken } from "../utils/crypto.js";
import { ForbiddenError, UnauthorizedError } from "../utils/errors.js";

function extractSessionToken(req: Request): string | null {
  const env = getEnv();
  const cookieToken = req.cookies?.[env.AUTH_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }

  const authHeader = req.header("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token.length > 0) {
      return token;
    }
  }

  return null;
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawToken = extractSessionToken(req);
    if (!rawToken) {
      throw new UnauthorizedError("Authentication token is missing");
    }

    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();

    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            userRoles: {
              where: { role: { isActive: true } },
              include: { role: true },
            },
          },
        },
        activeRole: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (!session || session.revokedAt !== null || session.expiresAt <= now) {
      throw new UnauthorizedError("Session is invalid or expired", "SESSION_EXPIRED");
    }

    if (!session.user.isActive) {
      throw new UnauthorizedError("User account is inactive", "USER_INACTIVE");
    }

    if (!session.activeRole.isActive) {
      throw new ForbiddenError("Active profile role is inactive");
    }

    const holdsActiveRole = session.user.userRoles.some(
      (ur) => ur.roleId === session.activeRoleId,
    );
    if (!holdsActiveRole) {
      throw new ForbiddenError("User is no longer assigned to the active profile role");
    }

    req.auth = {
      sessionId: session.id,
      expiresAt: session.expiresAt,
      user: {
        id: session.user.id,
        email: session.user.email,
        fullName: session.user.fullName,
        designation: session.user.designation,
        phone: session.user.phone,
        isActive: session.user.isActive,
        mustChangePassword: session.user.mustChangePassword,
      },
      activeRole: {
        id: session.activeRole.id,
        code: session.activeRole.code,
        name: session.activeRole.name,
        description: session.activeRole.description,
      },
      availableRoles: session.user.userRoles.map((ur) => ({
        id: ur.role.id,
        code: ur.role.code,
        name: ur.role.name,
        description: ur.role.description,
        isDefault: ur.isDefault,
      })),
      permissions: session.activeRole.rolePermissions.map((rp) => ({
        code: rp.permission.code,
        resource: rp.permission.resource,
        action: rp.permission.action,
      })),
    };

    // Best-effort sliding activity timestamp update
    void prisma.session
      .update({
        where: { id: session.id },
        data: { lastSeenAt: now },
      })
      .catch(() => undefined);

    next();
  } catch (err) {
    next(err);
  }
}

export function hasPermission(
  permissions: Array<{ resource: string; action: string }>,
  resource: string,
  action: string,
): boolean {
  return permissions.some(
    (p) =>
      (p.resource === resource && (p.action === action || p.action === "manage")) ||
      (p.resource === "*" && p.action === "manage"),
  );
}

export function requirePermission(resource: string, action: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }

    if (!hasPermission(req.auth.permissions, resource, action)) {
      next(
        new ForbiddenError(
          `Missing required permission: ${resource}:${action} for profile ${req.auth.activeRole.code}`,
        ),
      );
      return;
    }

    next();
  };
}
