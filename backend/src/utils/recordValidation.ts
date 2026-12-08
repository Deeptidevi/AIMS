import crypto from "node:crypto";
import { z } from "zod";

const emailCheckSchema = z.string().trim().email();

export function normalizeText(value?: string | null): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeEmail(value?: string | null): string | null {
  const cleaned = normalizeText(value);
  return cleaned ? cleaned.toLowerCase() : null;
}

export function normalizePhone(value?: string | null): string | null {
  const cleaned = normalizeText(value);
  if (!cleaned) return null;
  const digits = cleaned.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  if (digits.length >= 7 && digits.length <= 15) {
    return digits;
  }
  return null;
}

export function isValidPhone(value?: string | null): boolean {
  const normalized = normalizePhone(value);
  return normalized !== null && normalized.length >= 10 && normalized.length <= 15;
}

export function isValidEmail(value?: string | null): boolean {
  const cleaned = normalizeEmail(value);
  if (!cleaned) return false;
  return emailCheckSchema.safeParse(cleaned).success;
}

export function generateRecordCode(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `AIM-${datePart}-${randPart}`;
}

export interface RecordRowInput {
  companyName?: string | null;
  contactName?: string | null;
  designation?: string | null;
  phone?: string | null;
  email?: string | null;
  sector?: string | null;
  subSector?: string | null;
  city?: string | null;
  state?: string | null;
  dataSource?: string | null;
}

export interface RowValidationResult {
  valid: boolean;
  errors: string[];
  normalized: {
    companyName: string | null;
    contactName: string | null;
    designation: string | null;
    phone: string | null;
    normalizedPhone: string | null;
    email: string | null;
    sector: string | null;
    subSector: string | null;
    city: string | null;
    state: string | null;
    dataSource: string | null;
  };
}

export function validateLeadRow(raw: RecordRowInput): RowValidationResult {
  const companyName = normalizeText(raw.companyName);
  const contactName = normalizeText(raw.contactName);
  const designation = normalizeText(raw.designation);
  const phone = normalizeText(raw.phone);
  const normalizedPhone = normalizePhone(phone);
  const email = normalizeEmail(raw.email);
  const sector = normalizeText(raw.sector);
  const subSector = normalizeText(raw.subSector);
  const city = normalizeText(raw.city);
  const state = normalizeText(raw.state);
  const dataSource = normalizeText(raw.dataSource);

  const errors: string[] = [];

  if (!companyName) {
    errors.push("Company Name is required");
  }
  if (!contactName) {
    errors.push("Contact Person is required");
  }
  if (!phone && !email) {
    errors.push("Either Phone or Email is required");
  }
  if (phone && !isValidPhone(phone)) {
    errors.push("Phone must contain 10 to 15 digits");
  }
  if (email && !isValidEmail(email)) {
    errors.push("Email format is invalid");
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: {
      companyName,
      contactName,
      designation,
      phone,
      normalizedPhone,
      email,
      sector,
      subSector,
      city,
      state,
      dataSource,
    },
  };
}
