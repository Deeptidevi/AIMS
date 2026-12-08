import { Calendar, Filter, RefreshCw, Users } from "lucide-react";

interface CallerOption {
  id: string;
  fullName: string;
  designation: string;
}

interface DashboardFiltersProps {
  fromDate: string;
  toDate: string;
  callerId: string;
  callers: CallerOption[];
  isFetching: boolean;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onCallerChange: (value: string) => void;
  onApply: () => void;
  onTodayShortcut: () => void;
  onThisMonthShortcut: () => void;
  onRefresh: () => void;
  validationError?: string | null;
}

export function DashboardFilters({
  fromDate,
  toDate,
  callerId,
  callers,
  isFetching,
  onFromDateChange,
  onToDateChange,
  onCallerChange,
  onApply,
  onTodayShortcut,
  onThisMonthShortcut,
  onRefresh,
  validationError,
}: DashboardFiltersProps) {
  return (
    <section
      aria-label="Performance filters"
      className="rounded-xl border border-aim-border bg-white p-4 shadow-card"
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[150px] flex-1 sm:flex-initial">
          <label
            htmlFor="dashboard-from-date"
            className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500"
          >
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            From Date
          </label>
          <input
            id="dashboard-from-date"
            type="date"
            value={fromDate}
            onChange={(e) => onFromDateChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-aim-teal focus:ring-2 focus:ring-aim-teal/20"
          />
        </div>

        <div className="min-w-[150px] flex-1 sm:flex-initial">
          <label
            htmlFor="dashboard-to-date"
            className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500"
          >
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            To Date
          </label>
          <input
            id="dashboard-to-date"
            type="date"
            value={toDate}
            onChange={(e) => onToDateChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-aim-teal focus:ring-2 focus:ring-aim-teal/20"
          />
        </div>

        <div className="min-w-[200px] flex-1 sm:max-w-xs">
          <label
            htmlFor="dashboard-caller-select"
            className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500"
          >
            <Users className="h-3.5 w-3.5 text-slate-400" />
            Caller
          </label>
          <select
            id="dashboard-caller-select"
            value={callerId}
            onChange={(e) => onCallerChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-aim-teal focus:ring-2 focus:ring-aim-teal/20"
          >
            <option value="ALL">All Callers</option>
            {callers.map((caller) => (
              <option key={caller.id} value={caller.id}>
                {caller.fullName} ({caller.designation})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTodayShortcut}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-aim-teal hover:bg-teal-50 hover:text-aim-teal"
          >
            Today
          </button>

          <button
            type="button"
            onClick={onThisMonthShortcut}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-aim-teal hover:bg-teal-50 hover:text-aim-teal"
          >
            This Month
          </button>

          <button
            type="button"
            onClick={onApply}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg bg-aim-teal px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-aim-teal-hover disabled:opacity-60"
          >
            <Filter className="h-3.5 w-3.5" />
            Apply
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isFetching}
            aria-label="Refresh dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin text-aim-teal" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {validationError && (
        <p role="alert" className="mt-2 text-xs font-medium text-red-600">
          {validationError}
        </p>
      )}
    </section>
  );
}
