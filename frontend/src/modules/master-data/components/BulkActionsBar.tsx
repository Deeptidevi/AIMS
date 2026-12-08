import { CheckSquare, Download, Send, Trash2, UserPlus, X } from "lucide-react";

interface BulkActionsBarProps {
  selectedCount: number;
  canAssign: boolean;
  canWrite: boolean;
  canDelete: boolean;
  isBusy: boolean;
  onClearSelection: () => void;
  onAssignSelected: () => void;
  onVerifySelected: () => void;
  onPushToLead: () => void;
  onExportSelected: () => void;
  onDeleteSelected: () => void;
}

export function BulkActionsBar({
  selectedCount,
  canAssign,
  canWrite,
  canDelete,
  isBusy,
  onClearSelection,
  onAssignSelected,
  onVerifySelected,
  onPushToLead,
  onExportSelected,
  onDeleteSelected,
}: BulkActionsBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div
      role="region"
      aria-label="Bulk selection actions"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-aim-teal/30 bg-teal-50/90 px-4 py-2.5 shadow-card"
    >
      <div className="flex items-center gap-2 text-xs font-semibold text-aim-navy">
        <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-aim-teal px-1.5 text-[11px] font-bold text-white">
          {selectedCount}
        </span>
        <span>
          {selectedCount === 1 ? "1 record selected" : `${selectedCount} records selected`}
        </span>
        <button
          type="button"
          onClick={onClearSelection}
          className="ml-1 inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-600 hover:text-slate-900"
        >
          <X className="h-3 w-3" />
          Clear
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {canWrite && (
          <button
            type="button"
            disabled={isBusy}
            onClick={onVerifySelected}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
          >
            <CheckSquare className="h-3.5 w-3.5" />
            Verify Selected
          </button>
        )}

        {canAssign && (
          <button
            type="button"
            disabled={isBusy}
            onClick={onAssignSelected}
            className="inline-flex items-center gap-1 rounded-lg bg-aim-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-aim-navy-light disabled:opacity-50"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Assign Selected
          </button>
        )}

        {canWrite && (
          <button
            type="button"
            disabled={isBusy}
            onClick={onPushToLead}
            className="inline-flex items-center gap-1 rounded-lg bg-aim-teal px-3 py-1.5 text-xs font-semibold text-white hover:bg-aim-teal-hover disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Push to Lead/D1
          </button>
        )}

        <button
          type="button"
          disabled={isBusy}
          onClick={onExportSelected}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export Selected
        </button>

        {canDelete && (
          <button
            type="button"
            disabled={isBusy}
            onClick={onDeleteSelected}
            className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Selected
          </button>
        )}
      </div>
    </div>
  );
}
