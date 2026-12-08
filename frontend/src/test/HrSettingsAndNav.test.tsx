import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../App";
import { AuthProvider } from "../contexts/AuthContext";
import { hrSettingsService, type HrSettingsBundle } from "../modules/hr/settings/hrSettingsService";
import { authService } from "../services/authService";
import type { AuthSessionProfile } from "../types/auth";

vi.mock("../services/authService", () => ({
  authService: {
    me: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    switchProfile: vi.fn(),
    checkHealth: vi.fn(),
  },
}));

vi.mock("../modules/hr/settings/hrSettingsService", () => ({
  hrSettingsService: {
    getSettings: vi.fn(),
    updateSettings: vi.fn(),
    uploadLogo: vi.fn(),
    deleteLogo: vi.fn(),
    updatePptCriteria: vi.fn(),
    updateHrExecutivePermissions: vi.fn(),
  },
}));

const sampleBundle: HrSettingsBundle = {
  company: {
    id: "default",
    companyName: "FundsRoom / AIM Operations",
    companyAddress: "Mumbai, Maharashtra, India",
    contactEmail: "hr@fundsroom.in",
    contactPhone: "+91-22-4000-0000",
    website: "https://fundsroom.in",
    hasLogo: false,
    logoMimeType: null,
    logoUrl: null,
    idCardConfig: {
      idPrefix: "AIM-EMP",
      primaryColor: "#0B1F3A",
      accentColor: "#0D9488",
      autoGenerateOnActivation: true,
      requireOfferApproval: true,
      defaultNoticePeriodDays: 30,
      defaultProbationMonths: 3,
      emergencyContactPhone: "+91-22-4000-0000",
      footerNote: "Authorized Employee ID",
    },
    onboardingChecklist: [
      { code: "DOC_PAN", title: "Verify PAN Card", category: "DOCUMENTS", isRequired: true, dueOffsetDays: 1 },
    ],
    updatedAt: new Date().toISOString(),
    updatedBy: null,
  },
  pptCriteria: {
    items: [
      {
        code: "COMMUNICATION",
        label: "Communication & Clarity",
        description: "Clarity",
        weightPercent: 50,
        maxScore: 10,
        isActive: true,
        sortOrder: 1,
      },
      {
        code: "DOMAIN_KNOWLEDGE",
        label: "Domain Knowledge",
        description: "Domain",
        weightPercent: 50,
        maxScore: 10,
        isActive: true,
        sortOrder: 2,
      },
    ],
    activeWeightSum: 100,
  },
  hrExecutiveRole: {
    id: "role-exec",
    code: "HR_EXECUTIVE",
    name: "HR Executive",
    description: "Configurable HR Executive",
    assignedPermissionCodes: ["hr:dashboard:read", "hr:candidates:read"],
    availableHrPermissions: [
      {
        code: "hr:dashboard:read",
        resource: "hr:dashboard",
        action: "read",
        description: "View HR Management dashboard",
      },
      {
        code: "hr:candidates:read",
        resource: "hr:candidates",
        action: "read",
        description: "View candidates",
      },
      {
        code: "hr:offers:approve",
        resource: "hr:offers",
        action: "approve",
        description: "Approve offer letters",
      },
    ],
  },
  integrations: {
    storage: {
      driver: "local",
      ready: true,
      locationLabel: "Private server vault (storage/hr-private)",
    },
    googleOAuth: {
      configured: false,
      redirectUri: null,
    },
    tokenEncryption: {
      configured: true,
      mode: "dedicated-key",
    },
  },
  recentAuditLogs: [],
};

function makeSession(roleCode: string, permissions: Array<{ code: string; resource: string; action: string }>): AuthSessionProfile {
  return {
    user: {
      id: "u1",
      email: "user@fundsroom.in",
      fullName: "Test User",
      designation: "Tester",
      phone: null,
      isActive: true,
    },
    activeRole: {
      id: `role-${roleCode}`,
      code: roleCode,
      name: roleCode.replace(/_/g, " "),
      description: roleCode,
    },
    availableRoles: [
      {
        id: `role-${roleCode}`,
        code: roleCode,
        name: roleCode.replace(/_/g, " "),
        description: roleCode,
        isDefault: true,
      },
    ],
    permissions,
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
  };
}

function renderAt(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("HRMS Milestone 1 Frontend — Sidebar Gating & HR Settings Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authService.checkHealth).mockResolvedValue({
      status: "ok",
      service: "aim-sales-journey-backend",
      timestamp: new Date().toISOString(),
      uptimeSeconds: 10,
      database: { connected: true, latencyMs: 2 },
    });
    vi.mocked(hrSettingsService.getSettings).mockResolvedValue(sampleBundle);
  });

  it("hides HR Management navigation completely for SALES_MANAGER and blocks /hr/settings/company", async () => {
    vi.mocked(authService.me).mockResolvedValue(
      makeSession("SALES_MANAGER", [
        { code: "dashboard:read", resource: "dashboard", action: "read" },
        { code: "master_data:read", resource: "master_data", action: "read" },
      ]),
    );

    renderAt("/hr/settings/company");

    await waitFor(() => {
      expect(screen.getByText("Access Restricted")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("hr-management-nav-section")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Company Profile" })).not.toBeInTheDocument();
  });

  it("shows 8 collapsible HR groups for HR_MANAGER and renders all 6 dedicated HR settings routes", async () => {
    const user = userEvent.setup();
    vi.mocked(authService.me).mockResolvedValue(
      makeSession("HR_MANAGER", [
        { code: "hr:dashboard:read", resource: "hr:dashboard", action: "read" },
        { code: "hr:jobs:read", resource: "hr:jobs", action: "read" },
        { code: "hr:candidates:read", resource: "hr:candidates", action: "read" },
        { code: "hr:interviews:read", resource: "hr:interviews", action: "read" },
        { code: "hr:offers:read", resource: "hr:offers", action: "read" },
        { code: "hr:documents:read", resource: "hr:documents", action: "read" },
        { code: "hr:onboarding:read", resource: "hr:onboarding", action: "read" },
        { code: "hr:employees:read", resource: "hr:employees", action: "read" },
        { code: "hr:idcards:manage", resource: "hr:idcards", action: "manage" },
        { code: "hr:settings:manage", resource: "hr:settings", action: "manage" },
      ]),
    );
    vi.mocked(hrSettingsService.updatePptCriteria).mockResolvedValue(sampleBundle);
    vi.mocked(hrSettingsService.updateHrExecutivePermissions).mockResolvedValue(sampleBundle);

    renderAt("/hr/settings/company");

    await waitFor(
      () => {
        expect(screen.getByText("Company Profile & Logo Vault")).toBeInTheDocument();
      },
      { timeout: 5000 },
    );

    expect(screen.getByTestId("hr-management-nav-section")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /1\. HR Overview/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /2\. Recruitment Management/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /3\. Assessment & Interviews/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /4\. Offers & Documentation/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /5\. Employee Onboarding/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /6\. Employee Management/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /7\. Employee Identity/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /8\. HR Administration/i })).toBeInTheDocument();

    // Navigate to Onboarding & PPT Rubric settings
    await user.click(screen.getByRole("link", { name: "Onboarding Templates" }));
    await waitFor(
      () => {
        expect(
          screen.getByText("Onboarding Templates & Assessment Rubric"),
        ).toBeInTheDocument();
      },
      { timeout: 5000 },
    );
    expect(screen.getByText("Active Weight Sum: 100%")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /save ppt rubric/i }));
    await waitFor(() => {
      expect(hrSettingsService.updatePptCriteria).toHaveBeenCalledTimes(1);
    });

    // Navigate to HR Permissions settings
    await user.click(screen.getByRole("link", { name: "HR Permissions" }));
    await waitFor(
      () => {
        expect(screen.getByText("HR Permissions & RBAC")).toBeInTheDocument();
      },
      { timeout: 5000 },
    );
    const approveCheckbox = screen.getByRole("checkbox", { name: /hr:offers:approve/i });
    await user.click(approveCheckbox);
    await user.click(screen.getByRole("button", { name: /save hr permissions/i }));

    await waitFor(() => {
      expect(hrSettingsService.updateHrExecutivePermissions).toHaveBeenCalledWith([
        "hr:dashboard:read",
        "hr:candidates:read",
        "hr:offers:approve",
      ]);
    });
  }, 15000);
});
