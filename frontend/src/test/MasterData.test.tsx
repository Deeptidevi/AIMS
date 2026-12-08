import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../contexts/AuthContext";
import MasterDataPage from "../modules/master-data/MasterDataPage";
import {
  masterDataService,
  type MasterDataOverviewResponse,
} from "../modules/master-data/masterDataService";
import { authService } from "../services/authService";

vi.mock("../services/authService", () => ({
  authService: {
    me: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    switchProfile: vi.fn(),
    changePassword: vi.fn(),
    checkHealth: vi.fn(),
  },
}));

vi.mock("../modules/master-data/masterDataService", () => ({
  masterDataService: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    verify: vi.fn(),
    assignCaller: vi.fn(),
    pushToLead: vi.fn(),
    deleteRecords: vi.fn(),
    previewHeaders: vi.fn(),
    stageImport: vi.fn(),
    listImportBatches: vi.fn(),
    getImportBatch: vi.fn(),
    updateStagingRow: vi.fn(),
    commitImportBatch: vi.fn(),
    downloadExport: vi.fn(),
  },
}));

const overviewMock: MasterDataOverviewResponse = {
  progress: {
    overallProject: {
      completed: 15,
      total: 60,
      percentage: 25,
      label: "Records moved into Lead/D1+ out of Total Data",
    },
    currentPhase: {
      completed: 45,
      total: 60,
      percentage: 75,
      label: "Verified records out of Total Data",
    },
  },
  kpis: {
    totalData: 60,
    verified: 45,
    assigned: 30,
    readyToLead: 20,
    pushedToLead: 15,
    incomplete: 5,
  },
  filterOptions: {
    sectors: ["FinTech", "SaaS"],
    subSectors: ["Lending"],
    states: ["Maharashtra", "Karnataka"],
    dataSources: ["MANUAL", "EXCEL"],
    callers: [{ id: "c1", fullName: "Priya Verma", designation: "Caller" }],
  },
  pagination: { page: 1, pageSize: 25, total: 1, totalPages: 1 },
  records: [
    {
      id: "rec_1",
      recordCode: "AIM-20261202-AA11",
      companyId: "comp_1",
      companyName: "Apex Wealth Advisors",
      sector: "FinTech",
      subSector: "Lending",
      city: "Mumbai",
      state: "Maharashtra",
      address: null,
      website: null,
      contactId: "cont_1",
      contactName: "Vikram Desai",
      designation: "Director",
      phone: "9876543210",
      normalizedPhone: "9876543210",
      email: "vikram@apexwealth.in",
      dataSource: "MANUAL",
      verificationStatus: "VERIFIED",
      verifiedAt: new Date().toISOString(),
      currentStage: "MASTER",
      pushedToLeadAt: null,
      currentCallerId: null,
      callerName: null,
      callerDesignation: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
};

function renderMasterData() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <MemoryRouter>
          <MasterDataPage />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("Module 2 — Master Data UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authService.me).mockResolvedValue({
      user: {
        id: "u1",
        email: "admin@fundsroom.in",
        fullName: "Admin",
        designation: "Ops",
        phone: null,
        isActive: true,
      },
      activeRole: { id: "r1", code: "OPERATIONS_ADMIN", name: "Operations Admin", description: null },
      availableRoles: [],
      permissions: [{ code: "system:manage", resource: "*", action: "manage" }],
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    });
    vi.mocked(masterDataService.list).mockResolvedValue(overviewMock);
  });

  it("renders two progress bars, six KPI cards, all filters, controls, and records table without ModuleFoundationView", async () => {
    renderMasterData();

    expect(await screen.findByText("Apex Wealth Advisors")).toBeInTheDocument();
    expect(screen.queryByText(/Phase 1 Foundation Ready/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Planned Scope for Master Data/i)).not.toBeInTheDocument();

    expect(screen.getByText("Overall Project Progress")).toBeInTheDocument();
    expect(screen.getByText("Current Phase Progress")).toBeInTheDocument();

    const kpiSection = screen.getByRole("region", { name: "Master Data KPIs" });
    expect(within(kpiSection).getByText("Total Data")).toBeInTheDocument();
    expect(within(kpiSection).getByText("Verified")).toBeInTheDocument();
    expect(within(kpiSection).getByText("Assigned")).toBeInTheDocument();
    expect(within(kpiSection).getByText("Ready to Lead")).toBeInTheDocument();
    expect(within(kpiSection).getByText("Pushed to Lead")).toBeInTheDocument();
    expect(within(kpiSection).getByText("Incomplete")).toBeInTheDocument();

    expect(screen.getByLabelText("Search records")).toBeInTheDocument();
    expect(screen.getByLabelText("Sector")).toBeInTheDocument();
    expect(screen.getByLabelText("Sub-Sector")).toBeInTheDocument();
    expect(screen.getByLabelText("State")).toBeInTheDocument();
    expect(screen.getByLabelText("Data Source")).toBeInTheDocument();
    expect(screen.getByLabelText("Caller")).toBeInTheDocument();
    expect(screen.getByLabelText("Verification")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: /refresh/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add lead/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /paste data/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /upload excel/i })).toBeInTheDocument();
  });

  it("supports Add Lead modal, bulk selection bar, and Push to Lead/D1 workflow", async () => {
    vi.mocked(masterDataService.create).mockResolvedValue(overviewMock.records[0]!);
    vi.mocked(masterDataService.pushToLead).mockResolvedValue({
      pushedCount: 1,
      pushedIds: ["rec_1"],
      skipped: [],
    });

    const user = userEvent.setup();
    renderMasterData();

    await screen.findByText("Apex Wealth Advisors");

    // Open Add Lead modal and submit
    await user.click(screen.getByRole("button", { name: /add lead/i }));
    await user.type(screen.getByLabelText(/company name/i), "New Co");
    await user.type(screen.getByLabelText(/contact person/i), "Anita Rao");
    await user.type(screen.getByLabelText(/phone/i), "9812345678");
    await user.click(screen.getByRole("button", { name: /create lead/i }));

    await waitFor(() => {
      expect(masterDataService.create).toHaveBeenCalled();
    });

    // Select row -> bulk bar appears -> Push to Lead/D1
    await user.click(screen.getByLabelText("Select Apex Wealth Advisors"));
    expect(screen.getByText("1 record selected")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /push to lead\/d1/i }));
    await waitFor(() => {
      expect(masterDataService.pushToLead).toHaveBeenCalledWith(["rec_1"]);
    });
  });
});
