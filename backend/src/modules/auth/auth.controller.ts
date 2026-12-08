import type { CookieOptions, NextFunction, Request, Response } from "express";
import { getEnv } from "../../config/env.js";
import * as authService from "./auth.service.js";
import type { ChangePasswordInput, LoginInput, SwitchProfileInput } from "./auth.validator.js";

function buildSessionCookieOptions(expiresAt?: Date): CookieOptions {
  const env = getEnv();
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: "/",
    ...(expiresAt ? { expires: expiresAt } : {}),
  };
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as LoginInput;
    const result = await authService.loginWithEmail(body, {
      ipAddress: req.clientIp,
      userAgent: req.header("user-agent") ?? null,
      requestId: req.requestId,
    });

    const env = getEnv();
    res.cookie(env.AUTH_COOKIE_NAME, result.rawToken, buildSessionCookieOptions(result.expiresAt));

    res.status(200).json({
      success: true,
      data: {
        ...result.profile,
        expiresAt: result.expiresAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.auth) {
      await authService.logoutSession(req.auth, {
        ipAddress: req.clientIp,
        userAgent: req.header("user-agent") ?? null,
        requestId: req.requestId,
      });
    }

    const env = getEnv();
    res.clearCookie(env.AUTH_COOKIE_NAME, buildSessionCookieOptions());

    res.status(200).json({
      success: true,
      data: { message: "Logged out successfully" },
    });
  } catch (err) {
    next(err);
  }
}

export function me(req: Request, res: Response): void {
  const auth = req.auth!;
  res.status(200).json({
    success: true,
    data: {
      user: auth.user,
      activeRole: auth.activeRole,
      availableRoles: auth.availableRoles,
      permissions: auth.permissions,
      expiresAt: auth.expiresAt.toISOString(),
    },
  });
}

export async function switchProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as SwitchProfileInput;
    const updatedProfile = await authService.switchActiveProfile(req.auth!, body, {
      ipAddress: req.clientIp,
      userAgent: req.header("user-agent") ?? null,
      requestId: req.requestId,
    });

    res.status(200).json({
      success: true,
      data: {
        ...updatedProfile,
        expiresAt: req.auth!.expiresAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as ChangePasswordInput;
    const result = await authService.changeUserPassword(req.auth!, body, {
      ipAddress: req.clientIp,
      userAgent: req.header("user-agent") ?? null,
      requestId: req.requestId,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
