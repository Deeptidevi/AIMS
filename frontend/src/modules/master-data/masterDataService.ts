import { apiRequest } from "../../services/apiClient";

export type VerificationStatus = "PENDING" | "VERIFIED" | "INCOMPLETE" | "INVALID";

export interface MasterRecordItem {
  id: string;
  recordCode: string;
  companyId: string;
  companyName: string;
  sector: string | null;
  subSector: string | null;
  city: string | null;
  state: string | null;
  address: string | null;
  website: string | null;
  contactId: string | null;
  contactName: string | null;
  designation: string | null;
  phone: string | null;
  normalizedPhone: string | null;
  email: string | null;
  dataSource: string | null;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  currentStage: string;
  pushedToLeadAt: string | null;
  currentCallerId: string | null;
  callerName: string | null;
  callerDesignation: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MasterDataOverviewResponse {
  progress: {
    overallProject: {
      completed: number;
      total: number;
      percentage: number;
      label: string;
    };
    currentPhase: {
      completed: number;
      total: number;
      percentage: number;
      label: string;
    };
  };
  kpis: {
    totalData: number;
    verified: number;
    assigned: number;
    readyToLead: number;
    pushedToLead: number;
    incomplete: number;
  };
  filterOptions: {
    sectors: string[];
    subSectors: string[];
    states: string[];
    dataSources: string[];
    callers: Array<{
      id: string;
      fullName: string;
      designation: string;
    }>;
  };
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  records: MasterRecordItem[];
}

export interface MasterDataFilterParams {
  search?: string;
  sector?: string;
  subSector?: string;
  state?: string;
  dataSource?: string;
  callerId?: string;
  verificationStatus?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
}

export interface LeadUpsertPayload {
  companyName: string;
  contactName: string;
  designation?: string | null;
  phone?: string | null;
  email?: string | null;
  sector?: string | null;
  subSector?: string | null;
  city?: string | null;
  state?: string | null;
  address?: string | null;
  website?: string | null;
  dataSource?: string | null;
  verificationStatus?: VerificationStatus;
}

export interface StagingRowItem {
  id: string;
  rowNumber: number;
  rawDataJson: Record<string, string>;
  normalizedDataJson: {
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
  validationStatus: "PENDING" | "VALID" | "INVALID" | "DUPLICATE" | "COMMITTED" | "SKIPPED";
  errorsJson: string[] | null;
  duplicateOfRecordId: string | null;
  committedRecordId: string | null;
}

export interface ImportBatchItem {
  id: string;
  sourceType: "EXCEL" | "CSV" | "PASTE";
  fileName: string | null;
  status: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  committedRows: number;
  createdAt: string;
  committedAt: string | null;
  uploadedBy?: { id: string; fullName: string };
  stagingRows?: StagingRowItem[];
}

export interface HeaderPreviewResponse {
  headers: string[];
  suggestedMapping: Record<string, string>;
  totalRows: number;
  sampleRows: Array<Record<string, string>>;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export const masterDataService = {
  list(params: MasterDataFilterParams) {
    const query = new URLSearchParams();
    if (params.search) query.set("search", params.search);
    if (params.sector && params.sector !== "ALL") query.set("sector", params.sector);
    if (params.subSector && params.subSector !== "ALL") query.set("subSector", params.subSector);
    if (params.state && params.state !== "ALL") query.set("state", params.state);
    if (params.dataSource && params.dataSource !== "ALL") query.set("dataSource", params.dataSource);
    if (params.callerId && params.callerId !== "ALL") query.set("callerId", params.callerId);
    if (params.verificationStatus && params.verificationStatus !== "ALL") {
      query.set("verificationStatus", params.verificationStatus);
    }
    if (params.page) query.set("page", String(params.page));
    if (params.pageSize) query.set("pageSize", String(params.pageSize));
    if (params.sortBy) query.set("sortBy", params.sortBy);
    if (params.sortDir) query.set("sortDir", params.sortDir);

    return apiRequest<MasterDataOverviewResponse>(`/master-data?${query.toString()}`, {
      method: "GET",
    });
  },

  create(payload: LeadUpsertPayload) {
    return apiRequest<MasterRecordItem>("/master-data", {
      method: "POST",
      body: payload,
    });
  },

  update(id: string, payload: Partial<LeadUpsertPayload>) {
    return apiRequest<MasterRecordItem>(`/master-data/${id}`, {
      method: "PATCH",
      body: payload,
    });
  },

  verify(recordIds: string[], verificationStatus: VerificationStatus) {
    return apiRequest<{
      updatedCount: number;
      updatedIds: string[];
      skipped: Array<{ id: string; recordCode: string; reason: string }>;
    }>("/master-data/verify", {
      method: "POST",
      body: { recordIds, verificationStatus },
    });
  },

  assignCaller(recordIds: string[], callerId: string, reason?: string) {
    return apiRequest<{
      callerId: string;
      callerName: string;
      assignedCount: number;
      skippedSameCaller: number;
    }>("/master-data/assign", {
      method: "POST",
      body: { recordIds, callerId, reason },
    });
  },

  pushToLead(recordIds: string[], reason?: string) {
    return apiRequest<{
      pushedCount: number;
      pushedIds: string[];
      skipped: Array<{ id: string; recordCode: string; reason: string }>;
    }>("/master-data/push-to-lead", {
      method: "POST",
      body: { recordIds, reason },
    });
  },

  deleteRecords(recordIds: string[], reason?: string) {
    return apiRequest<{ deletedCount: number; deletedIds: string[] }>(
      "/master-data/delete",
      {
        method: "POST",
        body: { recordIds, confirmed: true, reason },
      },
    );
  },

  previewHeaders(payload: {
    sourceType: "EXCEL" | "CSV" | "PASTE";
    fileName?: string;
    fileBase64?: string;
    rawText?: string;
  }) {
    return apiRequest<HeaderPreviewResponse>("/imports/preview-headers", {
      method: "POST",
      body: payload,
    });
  },

  stageImport(payload: {
    sourceType: "EXCEL" | "CSV" | "PASTE";
    fileName?: string;
    fileBase64?: string;
    rawText?: string;
    columnMapping?: Record<string, string>;
  }) {
    return apiRequest<ImportBatchItem>("/imports/stage", {
      method: "POST",
      body: payload,
    });
  },

  listImportBatches() {
    return apiRequest<ImportBatchItem[]>("/imports", { method: "GET" });
  },

  getImportBatch(batchId: string) {
    return apiRequest<ImportBatchItem>(`/imports/${batchId}`, { method: "GET" });
  },

  updateStagingRow(batchId: string, rowId: string, payload: Record<string, string | null>) {
    return apiRequest<{ row: StagingRowItem; batch: ImportBatchItem }>(
      `/imports/${batchId}/rows/${rowId}`,
      {
        method: "PATCH",
        body: payload,
      },
    );
  },

  commitImportBatch(batchId: string, markVerified = false) {
    return apiRequest<{
      batchId: string;
      status: string;
      committedCount: number;
      invalidRows: number;
      duplicateRows: number;
    }>(`/imports/${batchId}/commit`, {
      method: "POST",
      body: { markVerified },
    });
  },

  async downloadExport(options: {
    scope: "selected" | "filtered" | "all";
    format: "xlsx" | "csv";
    ids?: string[];
    filters?: MasterDataFilterParams;
  }) {
    const query = new URLSearchParams({
      scope: options.scope,
      format: options.format,
    });
    if (options.scope === "selected" && options.ids?.length) {
      query.set("ids", options.ids.join(","));
    }
    if (options.scope === "filtered" && options.filters) {
      const f = options.filters;
      if (f.search) query.set("search", f.search);
      if (f.sector && f.sector !== "ALL") query.set("sector", f.sector);
      if (f.subSector && f.subSector !== "ALL") query.set("subSector", f.subSector);
      if (f.state && f.state !== "ALL") query.set("state", f.state);
      if (f.dataSource && f.dataSource !== "ALL") query.set("dataSource", f.dataSource);
      if (f.callerId && f.callerId !== "ALL") query.set("callerId", f.callerId);
      if (f.verificationStatus && f.verificationStatus !== "ALL") {
        query.set("verificationStatus", f.verificationStatus);
      }
    }

    const url = `${API_BASE_URL.replace(/\/$/, "")}/exports/master-data?${query.toString()}`;
    const response = await fetch(url, { credentials: "include" });
    if (!response.ok) {
      throw new Error("Export failed");
    }

    const blob = await response.blob();
    const disposition = response.headers.get("content-disposition") ?? "";
    const match = disposition.match(/filename="([^"]+)"/i);
    const fileName = match?.[1] ?? `aim-master-data.${options.format}`;

    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
  },
};
