import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetEnvCache } from "../src/config/env.js";
import {
  updateHrExecutivePermissionsSchema,
  updateHrSettingsSchema,
  updatePptCriteriaSchema,
} from "../src/modules/hr/settings/hrSettings.validator.js";
import {
  decodeBase64Upload,
  deletePrivateObject,
  readPrivateObject,
  resolveSafeLocalObjectPath,
  savePrivateObject,
} from "../src/utils/objectStorage.js";
import {
  decryptSecretToken,
  encryptSecretToken,
  generateOAuthStateNonce,
  hashOAuthStateNonce,
  signOAuthStatePayload,
  verifyOAuthStateSignature,
} from "../src/utils/tokenCrypto.js";

describe("HRMS Milestone 1 Unit Tests — Crypto, Private Storage & Validators", () => {
  const originalEnv = { ...process.env };
  let tempStorageDir = "";

  beforeEach(async () => {
    tempStorageDir = await fs.mkdtemp(path.join(os.tmpdir(), "aim-hr-unit-"));
    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/test?sslmode=require";
    process.env.AUTH_SESSION_SECRET = "a".repeat(64);
    process.env.HR_TOKEN_ENCRYPTION_KEY = "b".repeat(64);
    process.env.HR_STORAGE_DRIVER = "local";
    process.env.HR_LOCAL_STORAGE_DIR = tempStorageDir;
    resetEnvCache();
  });

  afterEach(async () => {
    process.env = { ...originalEnv };
    resetEnvCache();
    if (tempStorageDir) {
      await fs.rm(tempStorageDir, { recursive: true, force: true });
    }
  });

  it("encrypts and decrypts OAuth tokens using AES-256-GCM with fresh IVs and rejects tampering", () => {
    const token = "ya29.sample-access-token-secret-xyz";
    const c1 = encryptSecretToken(token);
    const c2 = encryptSecretToken(token);

    expect(c1).not.toBe(token);
    expect(c1).not.toBe(c2);
    expect(c1.startsWith("v1:")).toBe(true);
    expect(decryptSecretToken(c1)).toBe(token);
    expect(decryptSecretToken(c2)).toBe(token);

    const parts = c1.split(":");
    const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:AAAA${parts[3]?.slice(4)}`;
    expect(() => decryptSecretToken(tampered)).toThrowError(/decrypt/i);
    expect(() => decryptSecretToken("not-valid")).toThrowError(/format/i);
  });

  it("signs, verifies, and hashes OAuth state nonces securely", () => {
    const nonce = generateOAuthStateNonce();
    expect(nonce.length).toBeGreaterThanOrEqual(32);
    expect(hashOAuthStateNonce(nonce)).toHaveLength(64);

    const signed = signOAuthStatePayload({
      stateNonce: nonce,
      userId: "user_123",
      issuedAt: 1_700_000_000_000,
    });

    const verified = verifyOAuthStateSignature(signed);
    expect(verified.stateNonce).toBe(nonce);
    expect(verified.userId).toBe("user_123");

    expect(() => verifyOAuthStateSignature(`${signed}tampered`)).toThrowError(/invalid oauth state/i);
    expect(() => verifyOAuthStateSignature("malformed")).toThrowError(/malformed oauth state/i);
  });

  it("blocks path traversal and enforces containment in private local storage", async () => {
    expect(() => resolveSafeLocalObjectPath("../outside.png", tempStorageDir)).toThrow();
    expect(() => resolveSafeLocalObjectPath("hr-branding/../../secret.txt", tempStorageDir)).toThrow();
    expect(() => resolveSafeLocalObjectPath("/etc/passwd", tempStorageDir)).toThrow();
    expect(() => resolveSafeLocalObjectPath("C:\\Windows\\win.ini", tempStorageDir)).toThrow();
    expect(() => resolveSafeLocalObjectPath("hr-branding/bad\0.png", tempStorageDir)).toThrow();

    const samplePng = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 1]);
    const saved = await savePrivateObject({
      scope: "hr-branding",
      originalFilename: "My Company Logo!!.png",
      mimeType: "image/png",
      buffer: samplePng,
      allowedMimeTypes: ["image/png", "image/jpeg"],
      maxBytes: 1024 * 1024,
    });

    expect(saved.storageKey).toMatch(/^hr-branding\/\d{4}\/\d{2}\/.+-my-company-logo\.png$/);
    expect(saved.checksumSha256).toHaveLength(64);

    const readBack = await readPrivateObject(saved.storageKey);
    expect(readBack.equals(samplePng)).toBe(true);

    await deletePrivateObject(saved.storageKey);
    await expect(readPrivateObject(saved.storageKey)).rejects.toThrowError(/not found/i);

    await expect(
      savePrivateObject({
        scope: "hr-branding",
        originalFilename: "bad.exe",
        mimeType: "application/x-msdownload",
        buffer: samplePng,
        allowedMimeTypes: ["image/png"],
      }),
    ).rejects.toThrowError(/unsupported file type/i);
  });

  it("decodes data-URI base64 uploads and detects MIME mismatches", () => {
    const raw = Buffer.from("hello-logo").toString("base64");
    const decoded = decodeBase64Upload(`data:image/png;base64,${raw}`, "image/png");
    expect(decoded.buffer.toString("utf8")).toBe("hello-logo");

    expect(() => decodeBase64Upload(`data:image/jpeg;base64,${raw}`, "image/png")).toThrowError(
      /mime type mismatch/i,
    );
  });

  it("validates PPT criteria active weight sum equals 100% and unique codes", () => {
    const invalidSum = updatePptCriteriaSchema.safeParse({
      criteria: [
        { code: "A", label: "Crit A", weightPercent: 60, maxScore: 10, isActive: true, sortOrder: 1 },
        { code: "B", label: "Crit B", weightPercent: 30, maxScore: 10, isActive: true, sortOrder: 2 },
      ],
    });
    expect(invalidSum.success).toBe(false);

    const validWithInactive = updatePptCriteriaSchema.safeParse({
      criteria: [
        { code: "cr_a", label: "Crit A", weightPercent: 60, maxScore: 10, isActive: true, sortOrder: 1 },
        { code: "cr_b", label: "Crit B", weightPercent: 40, maxScore: 10, isActive: true, sortOrder: 2 },
        { code: "cr_c", label: "Legacy", weightPercent: 50, maxScore: 10, isActive: false, sortOrder: 3 },
      ],
    });
    expect(validWithInactive.success).toBe(true);
  });

  it("validates HR company settings and HR_EXECUTIVE permission list schemas", () => {
    const validSettings = updateHrSettingsSchema.safeParse({
      companyName: "FundsRoom",
      companyAddress: "Mumbai HQ",
      contactEmail: "hr@fundsroom.in",
      contactPhone: "+91-22-4000-0000",
      website: "https://fundsroom.in",
      idCardConfig: {
        idPrefix: "AIM-EMP",
        primaryColor: "#0B1F3A",
        accentColor: "#0D9488",
        autoGenerateOnActivation: true,
        requireOfferApproval: true,
        defaultNoticePeriodDays: 30,
        defaultProbationMonths: 3,
        emergencyContactPhone: "+91-22-4000-0000",
        footerNote: "Valid employee card",
      },
      onboardingChecklist: [
        { code: "PAN", title: "Verify PAN", category: "DOCUMENTS", isRequired: true, dueOffsetDays: 1 },
      ],
    });
    expect(validSettings.success).toBe(true);

    const perms = updateHrExecutivePermissionsSchema.safeParse({
      permissionCodes: ["hr:candidates:read", "hr:candidates:read"],
    });
    expect(perms.success).toBe(true);
    if (perms.success) {
      expect(perms.data.permissionCodes).toEqual(["hr:candidates:read"]);
    }
  });
});
