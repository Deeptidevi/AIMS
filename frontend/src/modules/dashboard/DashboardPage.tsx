import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { DashboardBanner } from "./components/DashboardBanner";
import { DashboardFilters } from "./components/DashboardFilters";
import { KpiCardsGrid } from "./components/KpiCardsGrid";
import { PerformanceAnalysisSection } from "./components/PerformanceAnalysisSection";
import { dashboardService } from "./dashboardService";

function toIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTodayIso(): string {
  return toIsoDate(new Date());
}

function getMonthStartIso(): string {
  const now = new Date();
  return toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1));
}

export default function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const appliedFromDate = searchParams.get("fromDate") || getMonthStartIso();
  const appliedToDate = searchParams.get("toDate") || getTodayIso();
  const appliedCallerId = searchParams.get("callerId") || "ALL";

  const [draftFromDate, setDraftFromDate] = useState(appliedFromDate);
  const [draftToDate, setDraftToDate] = useState(appliedToDate);
  const [draftCallerId, setDraftCallerId] = useState(appliedCallerId);
  const [validationError, setValidationError] = useState<string | null>(null);

  const dashboardQuery = useQuery({
    queryKey: ["master-dashboard", appliedFromDate, appliedToDate, appliedCallerId],
    queryFn: () =>
      dashboardService.getMasterDashboard({
        fromDate: appliedFromDate,
        toDate: appliedToDate,
        callerId: appliedCallerId,
      }),
  });

  const selectedCallerName = useMemo(() => {
    if (appliedCallerId === "ALL") return "All Callers";
    const found = dashboardQuery.data?.callers.find((c) => c.id === appliedCallerId);
    return found ? found.fullName : "Selected Caller";
  }, [appliedCallerId, dashboardQuery.data?.callers]);

  const commitFilters = (nextFrom: string, nextTo: string, nextCaller: string) => {
    if (nextFrom > nextTo) {
      setValidationError("From Date cannot be after To Date.");
      return;
    }
    setValidationError(null);
    const sameParams =
      nextFrom === appliedFromDate &&
      nextTo === appliedToDate &&
      nextCaller === appliedCallerId;

    if (sameParams) {
      void dashboardQuery.refetch();
      return;
    }

    const nextParams = new URLSearchParams();
    nextParams.set("fromDate", nextFrom);
    nextParams.set("toDate", nextTo);
    if (nextCaller && nextCaller !== "ALL") {
      nextParams.set("callerId", nextCaller);
    }
    setSearchParams(nextParams);
  };

  const handleTodayShortcut = () => {
    const today = getTodayIso();
    setDraftFromDate(today);
    setDraftToDate(today);
    commitFilters(today, today, draftCallerId);
  };

  const handleThisMonthShortcut = () => {
    const start = getMonthStartIso();
    const today = getTodayIso();
    setDraftFromDate(start);
    setDraftToDate(today);
    commitFilters(start, today, draftCallerId);
  };

  const handleCallerChange = (nextCaller: string) => {
    setDraftCallerId(nextCaller);
    commitFilters(draftFromDate, draftToDate, nextCaller);
  };

  return (
    <div className="space-y-5">
      <DashboardBanner
        data={dashboardQuery.data}
        fromDate={appliedFromDate}
        toDate={appliedToDate}
        selectedCallerName={selectedCallerName}
        isLoading={dashboardQuery.isLoading}
      />

      <DashboardFilters
        fromDate={draftFromDate}
        toDate={draftToDate}
        callerId={draftCallerId}
        callers={dashboardQuery.data?.callers ?? []}
        isFetching={dashboardQuery.isFetching}
        onFromDateChange={(v) => {
          setValidationError(null);
          setDraftFromDate(v);
        }}
        onToDateChange={(v) => {
          setValidationError(null);
          setDraftToDate(v);
        }}
        onCallerChange={handleCallerChange}
        onApply={() => commitFilters(draftFromDate, draftToDate, draftCallerId)}
        onTodayShortcut={handleTodayShortcut}
        onThisMonthShortcut={handleThisMonthShortcut}
        onRefresh={() => void dashboardQuery.refetch()}
        validationError={validationError}
      />

      {dashboardQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            <span>
              {dashboardQuery.error instanceof Error
                ? dashboardQuery.error.message
                : "Failed to load Master Dashboard metrics."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void dashboardQuery.refetch()}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 font-semibold text-red-700 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      <KpiCardsGrid data={dashboardQuery.data} isLoading={dashboardQuery.isLoading} />

      <PerformanceAnalysisSection
        data={dashboardQuery.data}
        isLoading={dashboardQuery.isLoading}
      />
    </div>
  );
}
