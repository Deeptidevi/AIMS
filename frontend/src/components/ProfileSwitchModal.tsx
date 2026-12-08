import { useState } from "react";
import { Check, RefreshCw, Shield, X } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { ApiClientError } from "../services/apiClient";

interface ProfileSwitchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfileSwitchModal({ isOpen, onClose }: ProfileSwitchModalProps) {
  const { session, switchProfile } = useAuth();
  const [pendingRoleId, setPendingRoleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !session) return null;

  const handleSelectRole = async (roleId: string) => {
    if (roleId === session.activeRole.id) {
      onClose();
      return;
    }

    setError(null);
    setPendingRoleId(roleId);
    try {
      await switchProfile(roleId);
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Failed to switch profile");
      }
    } finally {
      setPendingRoleId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="switch-profile-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-aim-teal/10 text-aim-teal">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <h2 id="switch-profile-title" className="text-sm font-semibold text-slate-900">
                Switch Active Profile
              </h2>
              <p className="text-xs text-slate-500">
                Select an authorized role profile for {session.user.fullName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 p-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {session.availableRoles.map((role) => {
            const isActive = role.id === session.activeRole.id;
            const isSwitching = pendingRoleId === role.id;

            return (
              <button
                key={role.id}
                type="button"
                disabled={pendingRoleId !== null}
                onClick={() => void handleSelectRole(role.id)}
                className={`flex w-full items-start justify-between rounded-lg border px-4 py-3 text-left transition ${
                  isActive
                    ? "border-aim-teal bg-teal-50/60"
                    : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-900">{role.name}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      {role.code}
                    </span>
                  </div>
                  {role.description && (
                    <p className="mt-1 text-xs text-slate-500">{role.description}</p>
                  )}
                </div>

                <span className="mt-0.5 flex h-5 w-5 items-center justify-center">
                  {isSwitching ? (
                    <RefreshCw className="h-4 w-4 animate-spin text-aim-teal" />
                  ) : isActive ? (
                    <Check className="h-4 w-4 text-aim-teal" />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end border-t border-slate-200 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
