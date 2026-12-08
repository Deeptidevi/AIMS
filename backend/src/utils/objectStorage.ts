import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getEnv } from "../config/env.js";
import { AppError, BadRequestError, NotFoundError } from "./errors.js";

export type HrStorageScope =
  | "hr-branding"
  | "candidate-docs"
  | "employee-docs"
  | "offer-letters"
  | "id-cards";

export interface SavePrivateObjectInput {
  scope: HrStorageScope;
  originalFilename: string;
  mimeType: string;
  buffer: Buffer;
  allowedMimeTypes?: readonly string[];
  maxBytes?: number;
}

export interface StoredPrivateObjectMetadata {
  storageKey: string;
  mimeType: string;
  fileSizeBytes: number;
  checksumSha256: string;
}

const MIME_EXTENSION_MAP: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/msword": "doc",
};

const BACKEND_ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export function getPrivateStorageRootDir(): string {
  const env = getEnv();
  const configured = env.HR_LOCAL_STORAGE_DIR;
  if (path.isAbsolute(configured)) {
    return path.resolve(configured);
  }
  return path.resolve(BACKEND_ROOT_DIR, configured);
}

/**
 * Resolves a private storageKey safely within the configured local private storage directory,
 * blocking path traversal (`..`), null bytes, Windows drive letters, or escaping out of root.
 */
export function resolveSafeLocalObjectPath(storageKey: string, rootDir = getPrivateStorageRootDir()): string {
  const normalizedInput = storageKey.replace(/\\/g, "/").trim();

  if (
    !normalizedInput ||
    normalizedInput.includes("\0") ||
    normalizedInput.startsWith("/") ||
    /^[a-zA-Z]:/.test(normalizedInput)
  ) {
    throw new BadRequestError("Invalid private storage key");
  }

  const segments = normalizedInput.split("/").filter(Boolean);
  if (segments.length < 2 || segments.some((seg) => seg === "." || seg === "..")) {
    throw new BadRequestError("Path traversal is not permitted in storage keys");
  }

  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, ...segments);

  if (resolvedTarget !== resolvedRoot && !resolvedTarget.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new BadRequestError("Resolved object path escapes private storage root");
  }

  return resolvedTarget;
}

export function sanitizeFilenameBase(originalFilename: string): string {
  const base = path.basename(originalFilename, path.extname(originalFilename));
  const cleaned = base
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned || "document";
}

/**
 * Decodes a base64 string (or data URI like `data:image/png;base64,...`) cleanly into a Buffer.
 */
export function decodeBase64Upload(
  fileBase64: string,
  expectedMimeType?: string,
): { buffer: Buffer; detectedMimeType?: string } {
  const trimmed = fileBase64.trim();
  if (!trimmed) {
    throw new BadRequestError("Uploaded file payload is empty");
  }

  let detectedMimeType: string | undefined;
  let base64Body = trimmed;

  const dataUriMatch = /^data:([^;,]+);base64,(.+)$/is.exec(trimmed);
  if (dataUriMatch && dataUriMatch[1] && dataUriMatch[2]) {
    detectedMimeType = dataUriMatch[1].toLowerCase().trim();
    base64Body = dataUriMatch[2].replace(/\s+/g, "");
  } else {
    base64Body = trimmed.replace(/\s+/g, "");
  }

  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64Body) || base64Body.length % 4 !== 0) {
    throw new BadRequestError("Invalid base64 file encoding");
  }

  const buffer = Buffer.from(base64Body, "base64");
  if (buffer.length === 0) {
    throw new BadRequestError("Decoded upload file is empty");
  }

  if (expectedMimeType && detectedMimeType && expectedMimeType.toLowerCase() !== detectedMimeType) {
    throw new BadRequestError(
      `MIME type mismatch: declared ${expectedMimeType} but payload contains ${detectedMimeType}`,
    );
  }

  return { buffer, detectedMimeType };
}

export function getPrivateStorageStatus() {
  const env = getEnv();
  if (env.HR_STORAGE_DRIVER === "s3") {
    const ready = Boolean(env.HR_S3_BUCKET && env.HR_S3_ACCESS_KEY_ID && env.HR_S3_SECRET_ACCESS_KEY);
    return {
      driver: "s3" as const,
      ready,
      locationLabel: env.HR_S3_BUCKET ? `s3://${env.HR_S3_BUCKET} (private)` : "S3 unconfigured",
    };
  }

  return {
    driver: "local" as const,
    ready: true,
    locationLabel: `Private server vault (${env.HR_LOCAL_STORAGE_DIR})`,
  };
}

/**
 * Stores an uploaded file inside private backend storage (never inside public web directories).
 * Returns randomized storage key and SHA-256 integrity checksum.
 */
export async function savePrivateObject(
  input: SavePrivateObjectInput,
): Promise<StoredPrivateObjectMetadata> {
  const env = getEnv();
  const normalizedMime = input.mimeType.toLowerCase().trim();
  const maxBytes = input.maxBytes ?? 5 * 1024 * 1024;

  if (input.allowedMimeTypes && !input.allowedMimeTypes.includes(normalizedMime)) {
    throw new BadRequestError(`Unsupported file type: ${normalizedMime}`);
  }

  if (input.buffer.length === 0) {
    throw new BadRequestError("Uploaded file is empty");
  }

  if (input.buffer.length > maxBytes) {
    throw new BadRequestError(
      `File exceeds maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB`,
    );
  }

  if (env.HR_STORAGE_DRIVER === "s3") {
    throw new AppError(
      501,
      "S3_DRIVER_NOT_ENABLED",
      "S3 private storage driver requires bucket credentials and SDK wiring; use HR_STORAGE_DRIVER=local in this environment.",
    );
  }

  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const safeBase = sanitizeFilenameBase(input.originalFilename);
  const ext = MIME_EXTENSION_MAP[normalizedMime] ?? "bin";
  const randomId = crypto.randomUUID();
  const storageKey = `${input.scope}/${year}/${month}/${randomId}-${safeBase}.${ext}`;

  const targetPath = resolveSafeLocalObjectPath(storageKey);
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, input.buffer);

  const checksumSha256 = crypto.createHash("sha256").update(input.buffer).digest("hex");

  return {
    storageKey,
    mimeType: normalizedMime,
    fileSizeBytes: input.buffer.length,
    checksumSha256,
  };
}

/**
 * Reads bytes from private backend storage after validating path containment.
 */
export async function readPrivateObject(storageKey: string): Promise<Buffer> {
  const env = getEnv();
  if (env.HR_STORAGE_DRIVER === "s3") {
    throw new AppError(501, "S3_DRIVER_NOT_ENABLED", "S3 private storage driver is not enabled.");
  }

  const targetPath = resolveSafeLocalObjectPath(storageKey);
  try {
    return await fs.readFile(targetPath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
      throw new NotFoundError("Stored private file was not found");
    }
    throw err;
  }
}

/**
 * Deletes a private stored object cleanly (best-effort when replacing logos/documents).
 */
export async function deletePrivateObject(storageKey: string): Promise<void> {
  const env = getEnv();
  if (env.HR_STORAGE_DRIVER === "s3") {
    return;
  }

  const targetPath = resolveSafeLocalObjectPath(storageKey);
  try {
    await fs.unlink(targetPath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") {
      throw err;
    }
  }
}
