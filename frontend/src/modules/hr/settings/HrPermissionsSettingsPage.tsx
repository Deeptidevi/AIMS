import { useEffect, useState, type FormEvent } from "react";
import { Save, ShieldCheck } from "lucide-react";
import { hrSettingsService } from "./hrSettingsService";
import { HrSettingsShell } from "./HrSettingsLayout";
import { useHrSettings } from "./useHrSettings";

export default function HrPermissionsSettingsPage() {
  const { bundle, isLoading, error, refetch, updateBundle } = useHrSettings();
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!bundle?.hrExecutiveRole) return;
    setSelectedCodes(bundle.hrExecutiveRole.assignedPermissionCodes);
  }, [bundle]);

  const togglePermission = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code],
    );
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSuccessMessage(null);
    setActionError(null);
    try {
      const updated = await hrSettingsService.updateHrExecutivePermissions(selectedCodes);
      updateBundle(updated);
      setSuccessMessage("HR Executive RBAC permissions updated in database.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update HR permissions.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <HrSettingsShell
      title="HR Permissions & RBAC"
      description="Manage granular HR permissions assigned to the HR Executive role."
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      successMessage={successMessage}
      actionError={actionError}
    >
      {bundle?.hrExecutiveRole && (
        <form onSubmit={handleSave} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-aim-teal" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {bundle.hrExecutiveRole.name} ({bundle.hrExecutiveRole.code})
                </h2>
                {bundle.hrExecutiveRole.description && (
                  <p className="text-xs text-slate-500">{bundle.hrExecutiveRole.description}</p>
                )}
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {selectedCodes.length} selected
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {bundle.hrExecutiveRole.availableHrPermissions.map((perm) => {
              const checked = selectedCodes.includes(perm.code);
              return (
                <label
                  key={perm.code}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                    checked
                      ? "border-aim-teal/50 bg-teal-50/40"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePermission(perm.code)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-aim-teal focus:ring-aim-teal"
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-slate-900">{perm.code}</p>
                    <p className="text-xs text-slate-600">
                      {perm.description ?? `${perm.resource} (${perm.action})`}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-lg bg-aim-teal px-4 py-2 text-sm font-semibold text-white hover:bg-aim-teal/90 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {isSaving ? "Saving..." : "Save HR Permissions"}
            </button>
          </div>
        </form>
      )}
    </HrSettingsShell>
  );
}
