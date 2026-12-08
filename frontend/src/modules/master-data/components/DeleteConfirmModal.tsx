import { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { ApiClientError } from "../../../services/apiClient";
import { masterDataService } from "../masterDataService";

interface DeleteConfirmModalProps {
  isOpen: boolean;
  selectedIds: string[];
  onClose: () => void;
  onDeleted: (message: string) => void;
}

export function DeleteConfirmModal({
  isOpen,
  selectedIds,
  onClose,
  onDeleted,
}: DeleteConfirmModalProps) {
  const [reason, setReason] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    setError(null);
    setIsDeleting(true);
    try {
      const res = await masterDataService.deleteRecords(selectedIds, reason || undefined);
      onDeleted(`Soft-deleted ${res.deletedCount} record(s) with audit trail preserved`);
      setReason("");
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to delete records");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-4 w-4" />
            <h2 id="delete-confirm-title" className="text-sm font-semibold">
              Confirm Safe Deletion ({selectedIds.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <p className="text-xs text-slate-600">
            You are about to soft-delete <strong>{selectedIds.length}</strong> master record(s).
            Active caller assignments will be cleared and complete audit history will be preserved.
          </p>

          <div>
            <label htmlFor="delete-reason" className="block text-xs font-medium text-slate-700">
              Reason (Optional)
            </label>
            <input
              id="delete-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Duplicate or invalid batch"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-aim-teal"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => void handleConfirm()}
              className="rounded-lg bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {isDeleting ? "Deleting..." : "Confirm Delete"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
