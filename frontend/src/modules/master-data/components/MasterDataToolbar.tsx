import {
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import type { MasterDataFilterParams, MasterDataOverviewResponse } from "../masterDataService";

interface MasterDataToolbarProps {
  filters: MasterDataFilterParams;
  searchInput: string;
  filterOptions?: MasterDataOverviewResponse["filterOptions"];
  isFetching: boolean;
  canWrite: boolean;
  onSearchInputChange: (value: string) => void;
  onFilterChange: (key: keyof MasterDataFilterParams, value: string) => void;
  onClearFilters: () => void;
  onRefresh: () => void;
  onOpenAddLead: () => void;
  onOpenPasteData: () => void;
  onOpenUploadExcel: () => void;
  onExport: (scope: "filtered" | "all", format: "xlsx" | "csv") => void;
}

export function MasterDataToolbar({
  filters,
  searchInput,
  filterOptions,
  isFetching,
  canWrite,
  onSearchInputChange,
  onFilterChange,
  onClearFilters,
  onRefresh,
  onOpenAddLead,
  onOpenPasteData,
  onOpenUploadExcel,
  onExport,
}: MasterDataToolbarProps) {
  return (
    <section
      aria-label="Master Data controls and filters"
      className="space-y-3 rounded-xl border border-aim-border bg-white p-4 shadow-card"
    >
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative min-w-[240px] flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            aria-label="Search records"
            placeholder="Search company, contact, mobile, email, or record ID..."
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-aim-teal focus:ring-2 focus:ring-aim-teal/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin text-aim-teal" : ""}`} />
            Refresh
          </button>

          {canWrite && (
            <>
              <button
                type="button"
                onClick={onOpenAddLead}
                className="inline-flex items-center gap-1.5 rounded-lg bg-aim-teal px-3 py-1.5 text-xs font-semibold text-white hover:bg-aim-teal-hover"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Lead
              </button>

              <button
                type="button"
                onClick={onOpenPasteData}
                className="inline-flex items-center gap-1.5 rounded-lg border border-aim-teal/40 bg-teal-50/70 px-3 py-1.5 text-xs font-semibold text-aim-teal hover:bg-teal-100/70"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                Paste Data
              </button>

              <button
                type="button"
                onClick={onOpenUploadExcel}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                Upload Excel
              </button>
            </>
          )}

          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => onExport("filtered", "xlsx")}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white"
              title="Export filtered records as Excel (.xlsx)"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              Export XLSX
            </button>
            <button
              type="button"
              onClick={() => onExport("filtered", "csv")}
              className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white"
              title="Export filtered records as CSV"
            >
              CSV
            </button>
          </div>
        </div>
      </div>

      {/* Six Filter Dropdowns + Clear */}
      <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
        <select
          aria-label="Sector"
          value={filters.sector ?? "ALL"}
          onChange={(e) => onFilterChange("sector", e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-aim-teal"
        >
          <option value="ALL">All Sectors</option>
          {(filterOptions?.sectors ?? []).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Sub-Sector"
          value={filters.subSector ?? "ALL"}
          onChange={(e) => onFilterChange("subSector", e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-aim-teal"
        >
          <option value="ALL">All Sub-Sectors</option>
          {(filterOptions?.subSectors ?? []).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="State"
          value={filters.state ?? "ALL"}
          onChange={(e) => onFilterChange("state", e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-aim-teal"
        >
          <option value="ALL">All States</option>
          {(filterOptions?.states ?? []).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Data Source"
          value={filters.dataSource ?? "ALL"}
          onChange={(e) => onFilterChange("dataSource", e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-aim-teal"
        >
          <option value="ALL">All Data Sources</option>
          {(filterOptions?.dataSources ?? []).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Caller"
          value={filters.callerId ?? "ALL"}
          onChange={(e) => onFilterChange("callerId", e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-aim-teal"
        >
          <option value="ALL">All Callers</option>
          <option value="UNASSIGNED">Unassigned</option>
          {(filterOptions?.callers ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.fullName}
            </option>
          ))}
        </select>

        <select
          aria-label="Verification"
          value={filters.verificationStatus ?? "ALL"}
          onChange={(e) => onFilterChange("verificationStatus", e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-aim-teal"
        >
          <option value="ALL">All Verification</option>
          <option value="VERIFIED">Verified</option>
          <option value="PENDING">Pending</option>
          <option value="INCOMPLETE">Incomplete</option>
          <option value="INVALID">Invalid</option>
        </select>

        <button
          type="button"
          onClick={onClearFilters}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          <X className="h-3.5 w-3.5" />
          Clear
        </button>
      </div>
    </section>
  );
}
