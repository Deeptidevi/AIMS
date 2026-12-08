import {
  AlertCircle,
  CheckCircle2,
  Database,
  Send,
  UserCheck,
  Zap,
} from "lucide-react";
import type { MasterDataOverviewResponse } from "../masterDataService";

interface MasterDataProgressAndKpisProps {
  data?: MasterDataOverviewResponse;
  isLoading: boolean;
}

export function MasterDataProgressAndKpis({
  data,
  isLoading,
}: MasterDataProgressAndKpisProps) {
  const overall = data?.progress.overallProject;
  const phase = data?.progress.currentPhase;
  const kpis = data?.kpis;

  return (
    <div className="space-y-4">
      {/* Two Progress Bars */}
      <section
        aria-label="Master Data progress indicators"
        className="grid gap-4 md:grid-cols-2"
      >
        <div className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-800">Overall Project Progress</p>
              <p className="text-[11px] text-slate-500">
                {overall?.label ?? "Records moved into Lead/D1+ out of Total Data"}
              </p>
            </div>
            <div className="text-right">
              <span className="text-lg font-bold text-aim-teal">
                {isLoading && !data ? "—" : `${overall?.percentage ?? 0}%`}
              </span>
              <p className="text-[11px] text-slate-500">
                {overall?.completed ?? 0} / {overall?.total ?? 0}
              </p>
            </div>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              role="progressbar"
              aria-label="Overall Project Progress"
              aria-valuenow={Math.min(overall?.percentage ?? 0, 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-full rounded-full bg-aim-teal transition-all duration-300"
              style={{ width: `${Math.min(overall?.percentage ?? 0, 100)}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-slate-800">Current Phase Progress</p>
              <p className="text-[11px] text-slate-500">
                {phase?.label ?? "Verified records out of Total Data"}
              </p>
            </div>
            <div className="text-right">
              <span className="text-lg font-bold text-sky-700">
                {isLoading && !data ? "—" : `${phase?.percentage ?? 0}%`}
              </span>
              <p className="text-[11px] text-slate-500">
                {phase?.completed ?? 0} / {phase?.total ?? 0}
              </p>
            </div>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              role="progressbar"
              aria-label="Current Phase Progress"
              aria-valuenow={Math.min(phase?.percentage ?? 0, 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-full rounded-full bg-sky-600 transition-all duration-300"
              style={{ width: `${Math.min(phase?.percentage ?? 0, 100)}%` }}
            />
          </div>
        </div>
      </section>

      {/* Six KPI Cards */}
      <section
        aria-label="Master Data KPIs"
        className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      >
        <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Data</span>
            <span className="rounded-lg bg-slate-100 p-1.5 text-slate-700">
              <Database className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading && !data ? "—" : (kpis?.totalData ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Active master records</p>
        </article>

        <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Verified</span>
            <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading && !data ? "—" : (kpis?.verified ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Quality checked records</p>
        </article>

        <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Assigned</span>
            <span className="rounded-lg bg-sky-50 p-1.5 text-sky-600">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading && !data ? "—" : (kpis?.assigned ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Assigned to callers</p>
        </article>

        <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Ready to Lead</span>
            <span className="rounded-lg bg-teal-50 p-1.5 text-aim-teal">
              <Zap className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading && !data ? "—" : (kpis?.readyToLead ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Verified in Master stage</p>
        </article>

        <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Pushed to Lead</span>
            <span className="rounded-lg bg-indigo-50 p-1.5 text-indigo-600">
              <Send className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading && !data ? "—" : (kpis?.pushedToLead ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Moved to D1 or higher</p>
        </article>

        <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Incomplete</span>
            <span className="rounded-lg bg-amber-50 p-1.5 text-amber-600">
              <AlertCircle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading && !data ? "—" : (kpis?.incomplete ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Missing required contact</p>
        </article>
      </section>
    </div>
  );
}
