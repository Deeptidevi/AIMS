import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

function formatUtcDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function getDefaultMonthRange(): { fromDate: string; toDate: string } {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return {
    fromDate: formatUtcDate(start),
    toDate: formatUtcDate(now),
  };
}

export const masterDashboardQuerySchema = z
  .object({
    fromDate: z
      .string()
      .regex(isoDateRegex, "fromDate must be YYYY-MM-DD")
      .optional(),
    toDate: z
      .string()
      .regex(isoDateRegex, "toDate must be YYYY-MM-DD")
      .optional(),
    callerId: z.string().trim().min(1).optional(),
  })
  .transform((raw) => {
    const defaults = getDefaultMonthRange();
    const fromDate = raw.fromDate ?? defaults.fromDate;
    const toDate = raw.toDate ?? defaults.toDate;
    const callerId =
      raw.callerId && raw.callerId.toUpperCase() !== "ALL" ? raw.callerId : undefined;
    return { fromDate, toDate, callerId };
  })
  .refine((data) => data.fromDate <= data.toDate, {
    message: "fromDate cannot be after toDate",
    path: ["fromDate"],
  });

export type MasterDashboardFilter = z.infer<typeof masterDashboardQuerySchema>;
