import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { ApiClientError } from "../../services/apiClient";
import { AddEditLeadModal } from "./components/AddEditLeadModal";
import { AssignCallerModal } from "./components/AssignCallerModal";
import { BulkActionsBar } from "./components/BulkActionsBar";
import { DeleteConfirmModal } from "./components/DeleteConfirmModal";
import { ImportStagingModal } from "./components/ImportStagingModal";
import { MasterDataProgressAndKpis } from "./components/MasterDataProgressAndKpis";
import { MasterDataTable } from "./components/MasterDataTable";
import { MasterDataToolbar } from "./components/MasterDataToolbar";
import {
  masterDataService,
  type MasterDataFilterParams,
  type MasterRecordItem,
} from "./masterDataService";

const DEFAULT_FILTERS: MasterDataFilterParams = {
  search: "",
  sector: "ALL",
  subSector: "ALL",
  state: "ALL",
  dataSource: "ALL",
  callerId: "ALL",
  verificationStatus: "ALL",
  page: 1,
  pageSize: 25,
  sortBy: "createdAt",
  sortDir: "desc",
};

export default function MasterDataPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();

  const canWrite = hasPermission("master_data", "write");
  const canAssign = hasPermission("master_data", "assign");
  const canDelete = hasPermission("master_data", "delete");

  const [filters, setFilters] = useState<MasterDataFilterParams>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkBusy, setIsBulkBusy] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MasterRecordItem | null>(null);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [deleteModalIds, setDeleteModalIds] = useState<string[] | null>(null);
  const [importModalMode, setImportModalMode] = useState<"EXCEL" | "PASTE" | null>(null);

  // Debounce search input -> filters.search
  useEffect(() => {
    const handle = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput ? prev : { ...prev, search: searchInput, page: 1 },
      );
    }, 300);
    return () => clearTimeout(handle);
  }, [searchInput]);

  const masterQuery = useQuery({
    queryKey: ["master-data", filters],
    queryFn: () => masterDataService.list(filters),
  });

  const records = useMemo(() => masterQuery.data?.records ?? [], [masterQuery.data?.records]);

  const invalidateMasterData = async (message?: string) => {
    if (message) {
      setFeedback({ type: "success", message });
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["master-data"] }),
      queryClient.invalidateQueries({ queryKey: ["master-dashboard"] }),
    ]);
  };

  const handleFilterChange = (key: keyof MasterDataFilterParams, value: string) => {
    setSelectedIds([]);
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1,
    }));
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setSelectedIds([]);
    setFilters(DEFAULT_FILTERS);
  };

  const handleSortChange = (field: string) => {
    setFilters((prev) => ({
      ...prev,
      sortBy: field,
      sortDir: prev.sortBy === field && prev.sortDir === "asc" ? "desc" : "asc",
      page: 1,
    }));
  };

  const handleToggleSelectAll = () => {
    const pageIds = records.map((r) => r.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleVerifyIds = async (ids: string[]) => {
    setIsBulkBusy(true);
    setFeedback(null);
    try {
      const res = await masterDataService.verify(ids, "VERIFIED");
      setSelectedIds([]);
      await invalidateMasterData(
        `Verified ${res.updatedCount} record(s)${
          res.skipped.length > 0 ? ` (${res.skipped.length} skipped: missing contact)` : ""
        }`,
      );
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof ApiClientError ? err.message : "Verification failed",
      });
    } finally {
      setIsBulkBusy(false);
    }
  };

  const handlePushIds = async (ids: string[]) => {
    setIsBulkBusy(true);
    setFeedback(null);
    try {
      const res = await masterDataService.pushToLead(ids);
      setSelectedIds([]);
      const skippedSummary =
        res.skipped.length > 0
          ? ` (${res.skipped.length} skipped: ${res.skipped[0]?.reason})`
          : "";
      if (res.pushedCount === 0 && res.skipped.length > 0) {
        setFeedback({
          type: "error",
          message: `No records pushed: ${res.skipped[0]?.reason}`,
        });
      } else {
        await invalidateMasterData(
          `Pushed ${res.pushedCount} record(s) to Lead/D1${skippedSummary}`,
        );
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof ApiClientError ? err.message : "Push to Lead/D1 failed",
      });
    } finally {
      setIsBulkBusy(false);
    }
  };

  const handleExport = async (
    scope: "selected" | "filtered" | "all",
    format: "xlsx" | "csv",
  ) => {
    setFeedback(null);
    try {
      await masterDataService.downloadExport({
        scope,
        format,
        ids: scope === "selected" ? selectedIds : undefined,
        filters,
      });
      setFeedback({
        type: "success",
        message: `Exported ${scope} records (${format.toUpperCase()})`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Export failed",
      });
    }
  };

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "error" ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="rounded p-0.5 hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {masterQuery.isError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          <span>
            {masterQuery.error instanceof Error
              ? masterQuery.error.message
              : "Failed to load Master Data"}
          </span>
          <button
            type="button"
            onClick={() => void masterQuery.refetch()}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 font-semibold text-red-700"
          >
            Retry
          </button>
        </div>
      )}

      <MasterDataProgressAndKpis
        data={masterQuery.data}
        isLoading={masterQuery.isLoading}
      />

      <MasterDataToolbar
        filters={filters}
        searchInput={searchInput}
        filterOptions={masterQuery.data?.filterOptions}
        isFetching={masterQuery.isFetching}
        canWrite={canWrite}
        onSearchInputChange={setSearchInput}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
        onRefresh={() => void masterQuery.refetch()}
        onOpenAddLead={() => {
          setEditingRecord(null);
          setLeadModalOpen(true);
        }}
        onOpenPasteData={() => setImportModalMode("PASTE")}
        onOpenUploadExcel={() => setImportModalMode("EXCEL")}
        onExport={(scope, format) => void handleExport(scope, format)}
      />

      <BulkActionsBar
        selectedCount={selectedIds.length}
        canAssign={canAssign}
        canWrite={canWrite}
        canDelete={canDelete}
        isBusy={isBulkBusy}
        onClearSelection={() => setSelectedIds([])}
        onAssignSelected={() => setAssignModalOpen(true)}
        onVerifySelected={() => void handleVerifyIds(selectedIds)}
        onPushToLead={() => void handlePushIds(selectedIds)}
        onExportSelected={() => void handleExport("selected", "xlsx")}
        onDeleteSelected={() => setDeleteModalIds(selectedIds)}
      />

      <MasterDataTable
        records={records}
        pagination={
          masterQuery.data?.pagination ?? {
            page: 1,
            pageSize: filters.pageSize ?? 25,
            total: 0,
            totalPages: 1,
          }
        }
        sortBy={filters.sortBy ?? "createdAt"}
        sortDir={filters.sortDir ?? "desc"}
        selectedIds={selectedIds}
        isLoading={masterQuery.isLoading}
        canWrite={canWrite}
        canDelete={canDelete}
        onToggleSelectAll={handleToggleSelectAll}
        onToggleSelectRow={handleToggleSelectRow}
        onSortChange={handleSortChange}
        onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
        onPageSizeChange={(pageSize) =>
          setFilters((prev) => ({ ...prev, pageSize, page: 1 }))
        }
        onEditRecord={(rec) => {
          setEditingRecord(rec);
          setLeadModalOpen(true);
        }}
        onVerifyRecord={(rec) => void handleVerifyIds([rec.id])}
        onPushRecord={(rec) => void handlePushIds([rec.id])}
        onDeleteRecord={(rec) => setDeleteModalIds([rec.id])}
      />

      <AddEditLeadModal
        isOpen={leadModalOpen}
        editingRecord={editingRecord}
        onClose={() => setLeadModalOpen(false)}
        onSaved={(msg) => void invalidateMasterData(msg)}
      />

      <AssignCallerModal
        isOpen={assignModalOpen}
        selectedIds={selectedIds}
        callers={masterQuery.data?.filterOptions.callers ?? []}
        onClose={() => setAssignModalOpen(false)}
        onAssigned={(msg) => {
          setSelectedIds([]);
          void invalidateMasterData(msg);
        }}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deleteModalIds && deleteModalIds.length > 0)}
        selectedIds={deleteModalIds ?? []}
        onClose={() => setDeleteModalIds(null)}
        onDeleted={(msg) => {
          setSelectedIds([]);
          void invalidateMasterData(msg);
        }}
      />

      <ImportStagingModal
        isOpen={importModalMode !== null}
        initialMode={importModalMode ?? "EXCEL"}
        onClose={() => setImportModalMode(null)}
        onCommitted={(msg) => void invalidateMasterData(msg)}
      />
    </div>
  );
}
