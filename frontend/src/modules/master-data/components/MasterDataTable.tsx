import { useMemo } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Mail,
  Phone,
  Send,
  Trash2,
} from "lucide-react";
import type { MasterRecordItem, VerificationStatus } from "../masterDataService";

interface MasterDataTableProps {
  records: MasterRecordItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  sortBy: string;
  sortDir: "asc" | "desc";
  selectedIds: string[];
  isLoading: boolean;
  canWrite: boolean;
  canDelete: boolean;
  onToggleSelectAll: () => void;
  onToggleSelectRow: (id: string) => void;
  onSortChange: (field: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onEditRecord: (record: MasterRecordItem) => void;
  onVerifyRecord: (record: MasterRecordItem) => void;
  onPushRecord: (record: MasterRecordItem) => void;
  onDeleteRecord: (record: MasterRecordItem) => void;
}

const columnHelper = createColumnHelper<MasterRecordItem>();

function VerificationBadge({ status }: { status: VerificationStatus }) {
  const styles: Record<VerificationStatus, string> = {
    VERIFIED: "border-emerald-200 bg-emerald-50 text-emerald-700",
    PENDING: "border-amber-200 bg-amber-50 text-amber-700",
    INCOMPLETE: "border-orange-200 bg-orange-50 text-orange-700",
    INVALID: "border-red-200 bg-red-50 text-red-700",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function MasterDataTable({
  records,
  pagination,
  sortBy,
  sortDir,
  selectedIds,
  isLoading,
  canWrite,
  canDelete,
  onToggleSelectAll,
  onToggleSelectRow,
  onSortChange,
  onPageChange,
  onPageSizeChange,
  onEditRecord,
  onVerifyRecord,
  onPushRecord,
  onDeleteRecord,
}: MasterDataTableProps) {
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allCurrentSelected =
    records.length > 0 && records.every((r) => selectedSet.has(r.id));

  const renderSortHeader = (label: string, field: string) => {
    const active = sortBy === field;
    return (
      <button
        type="button"
        onClick={() => onSortChange(field)}
        className="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
      >
        <span>{label}</span>
        {active ? (
          sortDir === "asc" ? (
            <ArrowUp className="h-3 w-3 text-aim-teal" />
          ) : (
            <ArrowDown className="h-3 w-3 text-aim-teal" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 text-slate-400" />
        )}
      </button>
    );
  };

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: "select",
        header: () => (
          <input
            type="checkbox"
            aria-label="Select all records on current page"
            checked={allCurrentSelected}
            onChange={onToggleSelectAll}
            className="h-3.5 w-3.5 rounded border-slate-300 text-aim-teal focus:ring-aim-teal"
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            aria-label={`Select ${row.original.companyName}`}
            checked={selectedSet.has(row.original.id)}
            onChange={() => onToggleSelectRow(row.original.id)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-aim-teal focus:ring-aim-teal"
          />
        ),
      }),
      columnHelper.accessor("recordCode", {
        header: () => renderSortHeader("Record ID", "recordCode"),
        cell: (info) => (
          <div>
            <span className="font-mono text-[11px] font-semibold text-slate-800">
              {info.getValue()}
            </span>
            <p className="text-[10px] text-slate-400">{info.row.original.currentStage}</p>
          </div>
        ),
      }),
      columnHelper.accessor("companyName", {
        header: () => renderSortHeader("Company Name", "companyName"),
        cell: (info) => (
          <div className="min-w-[150px]">
            <p className="font-semibold text-slate-900">{info.getValue()}</p>
            {info.row.original.dataSource && (
              <p className="text-[10px] text-slate-400">
                Src: {info.row.original.dataSource}
              </p>
            )}
          </div>
        ),
      }),
      columnHelper.accessor("contactName", {
        header: () => renderSortHeader("Contact Person", "contactName"),
        cell: (info) => (
          <span className="font-medium text-slate-800">{info.getValue() ?? "—"}</span>
        ),
      }),
      columnHelper.accessor("designation", {
        header: "Designation",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("phone", {
        header: "Phone",
        cell: (info) => {
          const val = info.getValue();
          if (!val) return <span className="text-slate-400">—</span>;
          return (
            <a
              href={`tel:${info.row.original.normalizedPhone ?? val}`}
              className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-aim-teal hover:underline"
            >
              <Phone className="h-3 w-3" />
              {val}
            </a>
          );
        },
      }),
      columnHelper.accessor("email", {
        header: "Email",
        cell: (info) => {
          const val = info.getValue();
          if (!val) return <span className="text-slate-400">—</span>;
          return (
            <a
              href={`mailto:${val}`}
              className="inline-flex items-center gap-1 text-slate-700 hover:text-aim-teal hover:underline"
            >
              <Mail className="h-3 w-3 shrink-0 text-slate-400" />
              <span className="max-w-[170px] truncate">{val}</span>
            </a>
          );
        },
      }),
      columnHelper.accessor("sector", {
        header: () => renderSortHeader("Sector", "sector"),
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("subSector", {
        header: "Sub-sector",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("city", {
        header: "City",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("state", {
        header: () => renderSortHeader("State", "state"),
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("callerName", {
        header: "Caller",
        cell: (info) => {
          const caller = info.getValue();
          if (!caller) {
            return (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                Unassigned
              </span>
            );
          }
          return <span className="font-medium text-slate-800">{caller}</span>;
        },
      }),
      columnHelper.accessor("verificationStatus", {
        header: () => renderSortHeader("Verification", "verificationStatus"),
        cell: (info) => <VerificationBadge status={info.getValue()} />,
      }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const rec = row.original;
          const canPush =
            rec.currentStage === "MASTER" &&
            rec.verificationStatus === "VERIFIED" &&
            Boolean(rec.normalizedPhone || rec.email);

          return (
            <div className="flex items-center gap-1">
              {canWrite && (
                <button
                  type="button"
                  onClick={() => onEditRecord(rec)}
                  title="Edit record"
                  aria-label={`Edit ${rec.companyName}`}
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
              )}

              {canWrite && rec.verificationStatus !== "VERIFIED" && (
                <button
                  type="button"
                  onClick={() => onVerifyRecord(rec)}
                  title="Mark Verified"
                  aria-label={`Verify ${rec.companyName}`}
                  className="rounded p-1 text-emerald-600 hover:bg-emerald-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </button>
              )}

              {canWrite && canPush && (
                <button
                  type="button"
                  onClick={() => onPushRecord(rec)}
                  title="Push to Lead/D1"
                  aria-label={`Push ${rec.companyName} to Lead/D1`}
                  className="rounded p-1 text-aim-teal hover:bg-teal-50"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              )}

              {canDelete && (
                <button
                  type="button"
                  onClick={() => onDeleteRecord(rec)}
                  title="Delete record"
                  aria-label={`Delete ${rec.companyName}`}
                  className="rounded p-1 text-red-500 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        },
      }),
    ],
    [
      allCurrentSelected,
      selectedSet,
      sortBy,
      sortDir,
      canWrite,
      canDelete,
      onToggleSelectAll,
      onToggleSelectRow,
      onSortChange,
      onEditRecord,
      onVerifyRecord,
      onPushRecord,
      onDeleteRecord,
    ],
  );

  const table = useReactTable({
    data: records,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const endItem = Math.min(pagination.page * pagination.pageSize, pagination.total);

  return (
    <section
      aria-label="Master Data records table"
      className="overflow-hidden rounded-xl border border-aim-border bg-white shadow-card"
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr
                key={hg.id}
                className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                {hg.headers.map((header) => (
                  <th key={header.id} className="whitespace-nowrap px-3 py-2.5">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-slate-100">
            {isLoading && records.length === 0 ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td colSpan={columns.length} className="px-3 py-3">
                    <div className="h-4 w-full rounded bg-slate-100" />
                  </td>
                </tr>
              ))
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-10 text-center text-slate-500">
                  <p className="text-sm font-medium text-slate-700">
                    No master records match your current criteria
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Use Add Lead, Paste Data, or Upload Excel to add records, or clear active filters.
                  </p>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={`transition-colors hover:bg-slate-50/80 ${
                    selectedSet.has(row.original.id) ? "bg-teal-50/40" : ""
                  }`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 py-2 text-slate-700">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-2.5 text-xs text-slate-600">
        <div className="flex items-center gap-3">
          <span>
            Showing <strong className="text-slate-900">{startItem}</strong>–
            <strong className="text-slate-900">{endItem}</strong> of{" "}
            <strong className="text-slate-900">{pagination.total}</strong> records
          </span>

          <label className="inline-flex items-center gap-1.5">
            <span>Rows:</span>
            <select
              aria-label="Rows per page"
              value={pagination.pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs text-slate-800"
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => onPageChange(pagination.page - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>

          <span className="px-2 text-xs font-medium text-slate-700">
            Page {pagination.page} of {pagination.totalPages}
          </span>

          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onPageChange(pagination.page + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
