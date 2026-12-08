import { apiRequest } from "../../services/apiClient";

export type PipelineStageKey = "MASTER" | "D1" | "C1" | "C2" | "C3" | "C4";

export interface MasterDashboardData {
  filters: {
    fromDate: string;
    toDate: string;
    callerId: string | null;
  };
  callers: Array<{
    id: string;
    fullName: string;
    designation: string;
  }>;
  kpis: {
    overallCompletion: {
      actual: number;
      target: number;
      percentage: number;
    };
    assignedRecords: {
      total: number;
      byStage: Record<PipelineStageKey, number>;
    };
    uniqueWorked: {
      count: number;
      totalActivities: number;
    };
    connectionRate: {
      connectedCalls: number;
      totalCalls: number;
      percentage: number;
    };
    meetings: {
      total: number;
      completed: number;
      scheduled: number;
    };
    leadToC4: {
      leadCount: number;
      c4Count: number;
      percentage: number;
    };
  };
  stageBreakdown: Array<{
    stage: PipelineStageKey;
    label: string;
    currentRecords: number;
    transitionsInPeriod: number;
    targetCount: number;
    actualCount: number;
    completionPercentage: number;
  }>;
  callerPerformance: Array<{
    callerId: string;
    fullName: string;
    designation: string;
    assignedRecords: number;
    uniqueWorked: number;
    totalCalls: number;
    connectedCalls: number;
    connectionRate: number;
    meetings: number;
    stageMoves: number;
    targetCount: number;
    actualCount: number;
    completionPercentage: number;
  }>;
  dailyTrend: Array<{
    date: string;
    uniqueWorked: number;
    calls: number;
    connectedCalls: number;
    meetings: number;
    stageMoves: number;
  }>;
  metricDefinitions: Record<string, string>;
}

export interface MasterDashboardQueryParams {
  fromDate: string;
  toDate: string;
  callerId?: string;
}

export const dashboardService = {
  getMasterDashboard(params: MasterDashboardQueryParams) {
    const search = new URLSearchParams({
      fromDate: params.fromDate,
      toDate: params.toDate,
    });
    if (params.callerId && params.callerId !== "ALL") {
      search.set("callerId", params.callerId);
    }
    return apiRequest<MasterDashboardData>(`/dashboard/master?${search.toString()}`, {
      method: "GET",
    });
  },
};
