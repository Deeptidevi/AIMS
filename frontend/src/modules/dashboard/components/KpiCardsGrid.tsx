import {
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  PhoneCall,
  Users,
} from "lucide-react";
import type { MasterDashboardData } from "../dashboardService";

interface KpiCardsGridProps {
  data?: MasterDashboardData;
  isLoading: boolean;
}

export function KpiCardsGrid({ data, isLoading }: KpiCardsGridProps) {
  if (isLoading && !data) {
    return (
      <section
        aria-label="Key performance indicators loading"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      >
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-32 animate-pulse rounded-xl border border-aim-border bg-white p-4 shadow-card"
          >
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-16 rounded bg-slate-200" />
            <div className="mt-4 h-2 w-full rounded bg-slate-100" />
          </div>
        ))}
      </section>
    );
  }

  const kpis = data?.kpis;
  const overallPct = kpis?.overallCompletion.percentage ?? 0;

  return (
    <section
      aria-label="Key performance indicators"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
    >
      {/* 1. Overall Completion */}
      <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Overall Completion</span>
          <span className="rounded-lg bg-teal-50 p-1.5 text-aim-teal">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="text-2xl font-bold text-slate-900">{overallPct}%</span>
          <span className="text-xs font-medium text-slate-600">
            {kpis?.overallCompletion.actual ?? 0} / {kpis?.overallCompletion.target ?? 0}
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            role="progressbar"
            aria-valuenow={Math.min(overallPct, 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-full rounded-full bg-aim-teal transition-all duration-300"
            style={{ width: `${Math.min(overallPct, 100)}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] text-slate-500">Actual vs Target</p>
      </article>

      {/* 2. Assigned Records */}
      <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Assigned Records</span>
          <span className="rounded-lg bg-sky-50 p-1.5 text-sky-600">
            <ClipboardList className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2.5 text-2xl font-bold text-slate-900">
          {kpis?.assignedRecords.total ?? 0}
        </p>
        <p className="mt-3 text-[11px] text-slate-500">
          D1: {kpis?.assignedRecords.byStage.D1 ?? 0} · C1: {kpis?.assignedRecords.byStage.C1 ?? 0} · C2:{" "}
          {kpis?.assignedRecords.byStage.C2 ?? 0}
        </p>
      </article>

      {/* 3. Unique Worked */}
      <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Unique Worked</span>
          <span className="rounded-lg bg-indigo-50 p-1.5 text-indigo-600">
            <Users className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2.5 text-2xl font-bold text-slate-900">
          {kpis?.uniqueWorked.count ?? 0}
        </p>
        <p className="mt-3 text-[11px] text-slate-500">
          Across {kpis?.uniqueWorked.totalActivities ?? 0} logged activities
        </p>
      </article>

      {/* 4. Connection Rate */}
      <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Connection Rate</span>
          <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600">
            <PhoneCall className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2.5 text-2xl font-bold text-slate-900">
          {kpis?.connectionRate.percentage ?? 0}%
        </p>
        <p className="mt-3 text-[11px] text-slate-500">
          {kpis?.connectionRate.connectedCalls ?? 0} connected / {kpis?.connectionRate.totalCalls ?? 0} calls
        </p>
      </article>

      {/* 5. Meetings */}
      <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Meetings</span>
          <span className="rounded-lg bg-amber-50 p-1.5 text-amber-600">
            <CalendarCheck className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2.5 text-2xl font-bold text-slate-900">
          {kpis?.meetings.total ?? 0}
        </p>
        <p className="mt-3 text-[11px] text-slate-500">
          {kpis?.meetings.completed ?? 0} completed · {kpis?.meetings.scheduled ?? 0} scheduled
        </p>
      </article>

      {/* 6. Lead -> C4 */}
      <article className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Lead → C4</span>
          <span className="rounded-lg bg-teal-50 p-1.5 text-aim-teal">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2.5 text-2xl font-bold text-slate-900">
          {kpis?.leadToC4.percentage ?? 0}%
        </p>
        <p className="mt-3 text-[11px] text-slate-500">
          {kpis?.leadToC4.c4Count ?? 0} C4 of {kpis?.leadToC4.leadCount ?? 0} leads
        </p>
      </article>
    </section>
  );
}
