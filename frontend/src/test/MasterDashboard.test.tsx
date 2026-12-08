import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "../modules/dashboard/DashboardPage";
import { dashboardService, type MasterDashboardData } from "../modules/dashboard/dashboardService";

vi.mock("../modules/dashboard/dashboardService", () => ({
  dashboardService: {
    getMasterDashboard: vi.fn(),
  },
}));

const sampleDashboard: MasterDashboardData = {
  filters: {
    fromDate: "2026-12-01",
    toDate: "2026-12-02",
    callerId: null,
  },
  callers: [
    { id: "c1", fullName: "Aarav Sharma", designation: "Caller Executive" },
    { id: "c2", fullName: "Priya Verma", designation: "Senior Caller" },
  ],
  kpis: {
    overallCompletion: { actual: 42, target: 60, percentage: 70 },
    assignedRecords: {
      total: 120,
      byStage: { MASTER: 10, D1: 50, C1: 30, C2: 15, C3: 10, C4: 5 },
    },
    uniqueWorked: { count: 48, totalActivities: 95 },
    connectionRate: { connectedCalls: 36, totalCalls: 60, percentage: 60 },
    meetings: { total: 14, completed: 8, scheduled: 6 },
    leadToC4: { leadCount: 110, c4Count: 5, percentage: 4.5 },
  },
  stageBreakdown: [
    {
      stage: "MASTER",
      label: "Master Data",
      currentRecords: 10,
      transitionsInPeriod: 0,
      targetCount: 0,
      actualCount: 0,
      completionPercentage: 0,
    },
    {
      stage: "D1",
      label: "Lead / D1",
      currentRecords: 50,
      transitionsInPeriod: 20,
      targetCount: 40,
      actualCount: 30,
      completionPercentage: 75,
    },
  ],
  callerPerformance: [
    {
      callerId: "c1",
      fullName: "Aarav Sharma",
      designation: "Caller Executive",
      assignedRecords: 70,
      uniqueWorked: 30,
      totalCalls: 40,
      connectedCalls: 25,
      connectionRate: 62.5,
      meetings: 9,
      stageMoves: 12,
      targetCount: 35,
      actualCount: 25,
      completionPercentage: 71.4,
    },
  ],
  dailyTrend: [
    { date: "2026-12-01", uniqueWorked: 22, calls: 28, connectedCalls: 18, meetings: 6, stageMoves: 5 },
    { date: "2026-12-02", uniqueWorked: 26, calls: 32, connectedCalls: 18, meetings: 8, stageMoves: 7 },
  ],
  metricDefinitions: {},
};

function renderDashboard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/?fromDate=2026-12-01&toDate=2026-12-02"]}>
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Module 1 — Master Dashboard UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders AIM Master Performance Dashboard, all 6 KPI cards, and zero Phase 1 placeholders", async () => {
    vi.mocked(dashboardService.getMasterDashboard).mockResolvedValue(sampleDashboard);
    renderDashboard();

    const kpiGrid = await screen.findByRole("region", { name: "Key performance indicators" });
    expect(screen.getByText("AIM Master Performance Dashboard")).toBeInTheDocument();
    expect(screen.queryByText(/Phase 1 Foundation Ready/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/PostgreSQL \/ Neon Connectivity/i)).not.toBeInTheDocument();

    expect(within(kpiGrid).getByText("Overall Completion")).toBeInTheDocument();
    expect(within(kpiGrid).getByText("Assigned Records")).toBeInTheDocument();
    expect(within(kpiGrid).getByText("Unique Worked")).toBeInTheDocument();
    expect(within(kpiGrid).getByText("Connection Rate")).toBeInTheDocument();
    expect(within(kpiGrid).getByText("Meetings")).toBeInTheDocument();
    expect(within(kpiGrid).getByText("Lead → C4")).toBeInTheDocument();

    expect(within(kpiGrid).getByText("120")).toBeInTheDocument();
    expect(within(kpiGrid).getByText("48")).toBeInTheDocument();
    expect(within(kpiGrid).getByText("14")).toBeInTheDocument();
    expect(within(kpiGrid).getByText("4.5%")).toBeInTheDocument();
    expect(screen.getByText("Caller Performance Breakdown")).toBeInTheDocument();
  });

  it("handles filter controls (Today, This Month, Caller dropdown, Apply) and empty datasets gracefully", async () => {
    vi.mocked(dashboardService.getMasterDashboard).mockResolvedValue({
      ...sampleDashboard,
      kpis: {
        overallCompletion: { actual: 0, target: 0, percentage: 0 },
        assignedRecords: { total: 0, byStage: { MASTER: 0, D1: 0, C1: 0, C2: 0, C3: 0, C4: 0 } },
        uniqueWorked: { count: 0, totalActivities: 0 },
        connectionRate: { connectedCalls: 0, totalCalls: 0, percentage: 0 },
        meetings: { total: 0, completed: 0, scheduled: 0 },
        leadToC4: { leadCount: 0, c4Count: 0, percentage: 0 },
      },
      callerPerformance: [],
      dailyTrend: [],
    });

    const user = userEvent.setup();
    renderDashboard();

    expect(await screen.findByText(/no activity recorded in the selected date range/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/caller/i), "c1");
    await waitFor(() => {
      expect(dashboardService.getMasterDashboard).toHaveBeenLastCalledWith(
        expect.objectContaining({ callerId: "c1" }),
      );
    });

    await user.click(screen.getByRole("button", { name: "Today" }));
    await waitFor(() => {
      const lastCall = vi.mocked(dashboardService.getMasterDashboard).mock.calls.at(-1)?.[0];
      expect(lastCall?.fromDate).toBe(lastCall?.toDate);
    });

    await user.click(screen.getByRole("button", { name: "This Month" }));
    await waitFor(() => {
      const lastCall = vi.mocked(dashboardService.getMasterDashboard).mock.calls.at(-1)?.[0];
      expect(lastCall?.fromDate.endsWith("-01")).toBe(true);
    });
  });

  it("renders error banner and retries on API failure", async () => {
    vi.mocked(dashboardService.getMasterDashboard).mockRejectedValueOnce(new Error("DB timeout"));
    const user = userEvent.setup();
    renderDashboard();

    expect(await screen.findByRole("alert")).toHaveTextContent("DB timeout");

    vi.mocked(dashboardService.getMasterDashboard).mockResolvedValueOnce(sampleDashboard);
    await user.click(screen.getByRole("button", { name: /retry/i }));
    expect(await screen.findByText("120")).toBeInTheDocument();
  });
});
