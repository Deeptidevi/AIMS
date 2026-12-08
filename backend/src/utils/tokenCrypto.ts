import crypto from "node:crypto";
import { getEnv } from "../config/env.js";
import { AppError, UnauthorizedError } from "./errors.js";

const AES_ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_BYTES = 32;
const FORMAT_PREFIX = "v1";

function deriveKeyFromSecret(secret: string, info: string): Buffer {
  const raw = crypto.hkdfSync(
    "sha256",
    Buffer.from(secret, "utf8"),
    Buffer.from("aim-hrms-hkdf-salt-v1", "utf8"),
    Buffer.from(info, "utf8"),
    KEY_BYTES,
  );
  return Buffer.from(raw);
}

function getTokenEncryptionKey(): Buffer {
  const env = getEnv();
  const configured = env.HR_TOKEN_ENCRYPTION_KEY?.trim();

  if (configured) {
    if (/^[0-9a-fA-F]{64}$/.test(configured)) {
      return Buffer.from(configured, "hex");
    }

    const asBase64 = Buffer.from(configured, "base64");
    if (asBase64.length === KEY_BYTES && asBase64.toString("base64").replace(/=+$/, "") === configured.replace(/=+$/, "")) {
      return asBase64;
    }

    return deriveKeyFromSecret(configured, "hr-oauth-token-aes-256-gcm-configured");
  }

  return deriveKeyFromSecret(env.AUTH_SESSION_SECRET, "hr-oauth-token-aes-256-gcm-default");
}

function getOAuthStateSigningKey(): Buffer {
  const env = getEnv();
  const base = env.HR_TOKEN_ENCRYPTION_KEY?.trim() || env.AUTH_SESSION_SECRET;
  return deriveKeyFromSecret(base, "hr-oauth-state-hmac-sha256");
}

/**
 * Encrypts sensitive OAuth credentials (access_token / refresh_token) using AES-256-GCM
 * with a unique 96-bit IV per value and authenticated tag verification.
 */
export function encryptSecretToken(plaintext: string): string {
  if (!plaintext) {
    throw new AppError(400, "EMPTY_SECRET_TOKEN", "Cannot encrypt an empty secret token");
  }

  const key = getTokenEncryptionKey();
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(AES_ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [
    FORMAT_PREFIX,
    iv.toString("base64url"),
    authTag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(":");
}

/**
 * Decrypts AES-256-GCM ciphertext produced by `encryptSecretToken`.
 * Throws if tampered, malformed, or encrypted with a different key.
 */
export function decryptSecretToken(ciphertext: string): string {
  const parts = ciphertext.split(":");
  if (parts.length !== 4 || parts[0] !== FORMAT_PREFIX) {
    throw new AppError(500, "TOKEN_DECRYPT_FAILED", "Invalid encrypted token envelope format");
  }

  const [, ivB64, tagB64, payloadB64] = parts;
  if (!ivB64 || !tagB64 || !payloadB64) {
    throw new AppError(500, "TOKEN_DECRYPT_FAILED", "Missing encrypted token envelope segment");
  }
  try {
    const key = getTokenEncryptionKey();
    const iv = Buffer.from(ivB64, "base64url");
    const authTag = Buffer.from(tagB64, "base64url");
    const payload = Buffer.from(payloadB64, "base64url");

    if (iv.length !== IV_BYTES || authTag.length !== 16) {
      throw new Error("Invalid IV or auth tag length");
    }

    const decipher = crypto.createDecipheriv(AES_ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(payload), decipher.final()]);
    return decrypted.toString("utf8");
  } catch (err) {
    throw new AppError(
      500,
      "TOKEN_DECRYPT_FAILED",
      err instanceof Error ? `Failed to decrypt OAuth token: ${err.message}` : "Failed to decrypt OAuth token",
    );
  }
}

export interface SignedOAuthStatePayload {
  stateNonce: string;
  userId: string;
  issuedAt: number;
  redirectAfter?: string;
}

export function generateOAuthStateNonce(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashOAuthStateNonce(stateNonce: string): string {
  return crypto.createHash("sha256").update(stateNonce, "utf8").digest("hex");
}

/**
 * Produces an HMAC-SHA256 signed OAuth `state` parameter binding a random nonce
 * to the initiating user ID and issuance timestamp.
 */
export function signOAuthStatePayload(payload: SignedOAuthStatePayload): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getOAuthStateSigningKey())
    .update(encodedPayload, "utf8")
    .digest("base64url");

  return `${encodedPayload}.${sig}`;
}

/**
 * Verifies HMAC-SHA256 signature and structural integrity of a returned OAuth `state`.
 */
export function verifyOAuthStateSignature(signedState: string): SignedOAuthStatePayload {
  const dotIndex = signedState.indexOf(".");
  if (dotIndex <= 0 || dotIndex === signedState.length - 1) {
    throw new UnauthorizedError("Malformed OAuth state parameter", "INVALID_OAUTH_STATE");
  }

  const encodedPayload = signedState.slice(0, dotIndex);
  const providedSig = signedState.slice(dotIndex + 1);

  const expectedSig = crypto
    .createHmac("sha256", getOAuthStateSigningKey())
    .update(encodedPayload, "utf8")
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    throw new UnauthorizedError("Invalid OAuth state signature", "INVALID_OAUTH_STATE");
  }

  try {
    const decoded = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as SignedOAuthStatePayload;
    if (!decoded.stateNonce || !decoded.userId || typeof decoded.issuedAt !== "number") {
      throw new Error("Missing OAuth state claims");
    }
    return decoded;
  } catch {
    throw new UnauthorizedError("Corrupted OAuth state payload", "INVALID_OAUTH_STATE");
  }
}
