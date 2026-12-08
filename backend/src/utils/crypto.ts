import crypto from "node:crypto";
import { getEnv } from "../config/env.js";

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashSessionToken(rawToken: string): string {
  const { AUTH_SESSION_SECRET } = getEnv();
  return crypto
    .createHmac("sha256", AUTH_SESSION_SECRET)
    .update(rawToken)
    .digest("hex");
}
