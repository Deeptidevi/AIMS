import { useState } from "react";
import { UserPlus, X } from "lucide-react";
import { ApiClientError } from "../../../services/apiClient";
import { masterDataService } from "../masterDataService";

interface AssignCallerModalProps {
  isOpen: boolean;
  selectedIds: string[];
  callers: Array<{ id: string; fullName: string; designation: string }>;
  onClose: () => void;
  onAssigned: (message: string) => void;
}

export function AssignCallerModal({
  isOpen,
  selectedIds,
  callers,
  onClose,
  onAssigned,
}: AssignCallerModalProps) {
  const [callerId, setCallerId] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!callerId) {
      setError("Please select a caller");
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await masterDataService.assignCaller(selectedIds, callerId, reason || undefined);
      onAssigned(
        `Assigned ${res.assignedCount} record(s) to ${res.callerName}${
          res.skippedSameCaller > 0 ? ` (${res.skippedSameCaller} already assigned)` : ""
        }`,
      );
      setCallerId("");
      setReason("");
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to assign caller");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-caller-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-aim-teal" />
            <h2 id="assign-caller-title" className="text-sm font-semibold text-slate-900">
              Assign Selected Records ({selectedIds.length})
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

        <form onSubmit={handleAssign} className="space-y-4 p-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="assign-caller-select" className="block text-xs font-medium text-slate-700">
              Select Caller *
            </label>
            <select
              id="assign-caller-select"
              value={callerId}
              onChange={(e) => setCallerId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-aim-teal"
            >
              <option value="">Choose an active caller...</option>
              {callers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.designation})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assign-reason" className="block text-xs font-medium text-slate-700">
              Assignment Note (Optional)
            </label>
            <input
              id="assign-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Q4 FinTech outreach batch"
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
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-aim-teal px-4 py-1.5 text-xs font-semibold text-white hover:bg-aim-teal-hover disabled:opacity-60"
            >
              {isSubmitting ? "Assigning..." : "Confirm Assignment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
