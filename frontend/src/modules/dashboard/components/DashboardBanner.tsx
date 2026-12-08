import { Activity, CalendarRange, TrendingUp } from "lucide-react";
import type { MasterDashboardData } from "../dashboardService";

interface DashboardBannerProps {
  data?: MasterDashboardData;
  fromDate: string;
  toDate: string;
  selectedCallerName: string;
  isLoading: boolean;
}

function formatReadableDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function DashboardBanner({
  data,
  fromDate,
  toDate,
  selectedCallerName,
  isLoading,
}: DashboardBannerProps) {
  const completion = data?.kpis.overallCompletion;
  const uniqueWorked = data?.kpis.uniqueWorked;
  const leadToC4 = data?.kpis.leadToC4;

  return (
    <section
      aria-label="AIM Master Performance Dashboard banner"
      className="rounded-xl bg-gradient-to-r from-[#0F2744] via-[#0E5A7A] to-[#0D9488] p-5 text-white shadow-card"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-teal-100">
              <CalendarRange className="h-3.5 w-3.5" />
              {formatReadableDate(fromDate)} — {formatReadableDate(toDate)}
            </span>
            <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-100">
              Scope: {selectedCallerName}
            </span>
          </div>

          <h2 className="text-xl font-bold tracking-tight text-white">
            AIM Master Performance Dashboard
          </h2>

          <p className="text-xs text-slate-100/90">
            Unique activity and stage conversion:{" "}
            <span className="font-semibold text-white">
              {isLoading ? "—" : `${uniqueWorked?.count ?? 0} unique records worked`}
            </span>{" "}
            ({isLoading ? "—" : `${uniqueWorked?.totalActivities ?? 0} total activities`}) ·{" "}
            <span className="font-semibold text-white">
              {isLoading ? "—" : `${leadToC4?.percentage ?? 0}% Lead → C4`}
            </span>
          </p>
        </div>

        <div className="min-w-[240px] rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-teal-100">
              <TrendingUp className="h-4 w-4" />
              <span>Overall Completion</span>
            </div>
            <span className="text-lg font-bold text-white">
              {isLoading ? "—" : `${completion?.percentage ?? 0}%`}
            </span>
          </div>

          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-teal-300 transition-all duration-300"
              style={{ width: `${Math.min(completion?.percentage ?? 0, 100)}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-100/90">
            <span className="inline-flex items-center gap-1">
              <Activity className="h-3 w-3 text-teal-200" />
              Actual vs Target
            </span>
            <span className="font-semibold text-white">
              {isLoading ? "—" : `${completion?.actual ?? 0} / ${completion?.target ?? 0}`}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
