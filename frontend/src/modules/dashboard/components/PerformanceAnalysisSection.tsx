import { useMemo, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowUpDown, BarChart2, Layers, Users2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MasterDashboardData } from "../dashboardService";

interface PerformanceAnalysisSectionProps {
  data?: MasterDashboardData;
  isLoading: boolean;
}

type CallerPerfRow = MasterDashboardData["callerPerformance"][number];
const columnHelper = createColumnHelper<CallerPerfRow>();

export function PerformanceAnalysisSection({
  data,
  isLoading,
}: PerformanceAnalysisSectionProps) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("fullName", {
        header: "Caller",
        cell: (info) => (
          <div>
            <p className="font-semibold text-slate-900">{info.getValue()}</p>
            <p className="text-[11px] text-slate-500">{info.row.original.designation}</p>
          </div>
        ),
      }),
      columnHelper.accessor("assignedRecords", {
        header: "Assigned",
      }),
      columnHelper.accessor("uniqueWorked", {
        header: "Unique Worked",
      }),
      columnHelper.accessor("totalCalls", {
        header: "Calls",
        cell: (info) => (
          <span>
            {info.getValue()}{" "}
            <span className="text-[11px] text-slate-400">
              ({info.row.original.connectedCalls} conn)
            </span>
          </span>
        ),
      }),
      columnHelper.accessor("connectionRate", {
        header: "Conn. Rate",
        cell: (info) => `${info.getValue()}%`,
      }),
      columnHelper.accessor("meetings", {
        header: "Meetings",
      }),
      columnHelper.accessor("stageMoves", {
        header: "Stage Moves",
      }),
      columnHelper.accessor("completionPercentage", {
        header: "Target vs Actual",
        cell: (info) => {
          const pct = info.getValue();
          return (
            <div className="min-w-[120px]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">{pct}%</span>
                <span className="text-[11px] text-slate-500">
                  {info.row.original.actualCount}/{info.row.original.targetCount}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-aim-teal"
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>
            </div>
          );
        },
      }),
    ],
    [],
  );

  const callerRows = useMemo(() => data?.callerPerformance ?? [], [data?.callerPerformance]);

  const table = useReactTable({
    data: callerRows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const hasTrendActivity = useMemo(
    () =>
      (data?.dailyTrend ?? []).some(
        (d) => d.uniqueWorked > 0 || d.calls > 0 || d.meetings > 0 || d.stageMoves > 0,
      ),
    [data?.dailyTrend],
  );

  if (isLoading && !data) {
    return (
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-xl border border-aim-border bg-white p-4 shadow-card" />
        <div className="h-72 animate-pulse rounded-xl border border-aim-border bg-white p-4 shadow-card" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Row 1: Daily Trend Chart + Stage Pipeline Breakdown */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Daily Performance Trend */}
        <section className="rounded-xl border border-aim-border bg-white p-5 shadow-card xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 className="h-4 w-4 text-aim-teal" />
              <h3 className="text-sm font-semibold text-slate-900">
                Daily Activity & Conversion Trend
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">
              Distinct records worked vs calls & moves
            </span>
          </div>

          {!hasTrendActivity ? (
            <div className="flex h-60 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center">
              <BarChart2 className="h-7 w-7 text-slate-300" />
              <p className="mt-2 text-xs font-medium text-slate-600">
                No activity recorded in the selected date range
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Calls, follow-ups, meetings, and stage transitions will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.dailyTrend ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748B" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="uniqueWorked" name="Unique Worked" fill="#0D9488" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="connectedCalls" name="Connected Calls" fill="#0E5A7A" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="stageMoves" name="Stage Moves" fill="#0F2744" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Pipeline Stage Breakdown & Target Achievement */}
        <section className="rounded-xl border border-aim-border bg-white p-5 shadow-card xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-aim-teal" />
              <h3 className="text-sm font-semibold text-slate-900">
                Pipeline Stage & Target Breakdown
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">Assigned vs Period Target</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3">Stage</th>
                  <th className="px-2 py-2 text-right">Assigned</th>
                  <th className="px-2 py-2 text-right">Moves</th>
                  <th className="pl-2 py-2 text-right">Target / Actual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.stageBreakdown ?? []).map((row) => (
                  <tr key={row.stage} className="hover:bg-slate-50/80">
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{row.label}</td>
                    <td className="px-2 py-2.5 text-right text-slate-700">
                      {row.currentRecords}
                    </td>
                    <td className="px-2 py-2.5 text-right text-slate-700">
                      {row.transitionsInPeriod}
                    </td>
                    <td className="pl-2 py-2.5 text-right">
                      {row.stage === "MASTER" ? (
                        <span className="text-[11px] text-slate-400">Repository</span>
                      ) : (
                        <div className="inline-flex flex-col items-end">
                          <span className="font-semibold text-slate-800">
                            {row.actualCount} / {row.targetCount}{" "}
                            <span className="text-[11px] text-aim-teal">
                              ({row.completionPercentage}%)
                            </span>
                          </span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Row 2: Caller Performance Breakdown Table */}
      <section className="rounded-xl border border-aim-border bg-white p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users2 className="h-4 w-4 text-aim-teal" />
            <h3 className="text-sm font-semibold text-slate-900">
              Caller Performance Breakdown
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">
            {callerRows.length} active {callerRows.length === 1 ? "caller" : "callers"} in scope
          </span>
        </div>

        {callerRows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
            No active callers found for the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr
                    key={headerGroup.id}
                    className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-slate-800"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="h-3 w-3 text-slate-400" />
                        </button>
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-slate-100">
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-3 py-2.5 text-slate-700">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
