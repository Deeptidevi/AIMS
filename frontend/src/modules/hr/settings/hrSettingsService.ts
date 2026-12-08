import { apiRequest } from "../../../services/apiClient";

export interface OnboardingChecklistItem {
  code: string;
  title: string;
  category: "DOCUMENTS" | "PAYROLL" | "IT" | "TRAINING" | "COMPLIANCE";
  isRequired: boolean;
  dueOffsetDays: number;
}

export interface IdCardConfig {
  idPrefix: string;
  primaryColor: string;
  accentColor: string;
  autoGenerateOnActivation: boolean;
  requireOfferApproval: boolean;
  defaultNoticePeriodDays: number;
  defaultProbationMonths: number;
  emergencyContactPhone: string;
  footerNote: string;
}

export interface HrCompanySettings {
  id: string;
  companyName: string;
  companyAddress: string;
  contactEmail: string;
  contactPhone: string;
  website: string | null;
  hasLogo: boolean;
  logoMimeType: string | null;
  logoUrl: string | null;
  idCardConfig: IdCardConfig;
  onboardingChecklist: OnboardingChecklistItem[];
  updatedAt: string;
  updatedBy: {
    id: string;
    fullName: string;
    email: string;
  } | null;
}

export interface PptCriterionItem {
  id?: string;
  code: string;
  label: string;
  description: string | null;
  weightPercent: number;
  maxScore: number;
  isActive: boolean;
  sortOrder: number;
}

export interface HrPermissionOption {
  code: string;
  resource: string;
  action: string;
  description: string | null;
}

export interface HrExecutiveRoleConfig {
  id: string;
  code: string;
  name: string;
  description: string | null;
  assignedPermissionCodes: string[];
  availableHrPermissions: HrPermissionOption[];
}

export interface HrIntegrationsStatus {
  storage: {
    driver: "local" | "s3";
    ready: boolean;
    locationLabel: string;
  };
  googleOAuth: {
    configured: boolean;
    redirectUri: string | null;
  };
  tokenEncryption: {
    configured: boolean;
    mode: "dedicated-key" | "hkdf-session-derived";
  };
}

export interface HrAuditLogEntry {
  id: string;
  module: string;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  createdAt: string;
  actor: { id: string; fullName: string; email: string } | null;
  activeRole: { id: string; code: string; name: string } | null;
}

export interface HrSettingsBundle {
  company: HrCompanySettings;
  pptCriteria: {
    items: PptCriterionItem[];
    activeWeightSum: number;
  };
  hrExecutiveRole: HrExecutiveRoleConfig | null;
  integrations: HrIntegrationsStatus;
  recentAuditLogs: HrAuditLogEntry[];
}

export interface UpdateHrSettingsPayload {
  companyName: string;
  companyAddress: string;
  contactEmail: string;
  contactPhone: string;
  website: string | null;
  idCardConfig: IdCardConfig;
  onboardingChecklist: OnboardingChecklistItem[];
}

export const hrSettingsService = {
  getSettings(): Promise<HrSettingsBundle> {
    return apiRequest<HrSettingsBundle>("/hr/settings");
  },

  updateSettings(payload: UpdateHrSettingsPayload): Promise<HrSettingsBundle> {
    return apiRequest<HrSettingsBundle>("/hr/settings", {
      method: "PUT",
      body: payload,
    });
  },

  uploadLogo(payload: {
    fileName: string;
    mimeType: "image/png" | "image/jpeg" | "image/webp";
    fileBase64: string;
  }): Promise<HrSettingsBundle> {
    return apiRequest<HrSettingsBundle>("/hr/settings/logo", {
      method: "POST",
      body: payload,
    });
  },

  deleteLogo(): Promise<HrSettingsBundle> {
    return apiRequest<HrSettingsBundle>("/hr/settings/logo", {
      method: "DELETE",
    });
  },

  updatePptCriteria(criteria: PptCriterionItem[]): Promise<HrSettingsBundle> {
    return apiRequest<HrSettingsBundle>("/hr/settings/ppt-criteria", {
      method: "PUT",
      body: { criteria },
    });
  },

  updateHrExecutivePermissions(permissionCodes: string[]): Promise<HrSettingsBundle> {
    return apiRequest<HrSettingsBundle>("/hr/settings/roles/hr-executive/permissions", {
      method: "PUT",
      body: { permissionCodes },
    });
  },
};
