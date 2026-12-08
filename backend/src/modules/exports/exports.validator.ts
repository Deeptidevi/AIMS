import { z } from "zod";
import { verificationStatusEnum } from "../master-data/masterData.validator.js";

export const exportMasterDataQuerySchema = z.object({
  scope: z.enum(["selected", "filtered", "all"]).default("filtered"),
  format: z.enum(["xlsx", "csv"]).default("xlsx"),
  ids: z.string().trim().optional(),
  search: z.string().trim().optional(),
  sector: z.string().trim().optional(),
  subSector: z.string().trim().optional(),
  state: z.string().trim().optional(),
  dataSource: z.string().trim().optional(),
  callerId: z.string().trim().optional(),
  verificationStatus: verificationStatusEnum.optional(),
});

export type ExportMasterDataQuery = z.infer<typeof exportMasterDataQuerySchema>;
