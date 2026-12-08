import { useEffect, useState, type FormEvent } from "react";
import { FileSignature, Save } from "lucide-react";
import { hrSettingsService, type IdCardConfig } from "./hrSettingsService";
import { HrSettingsShell } from "./HrSettingsLayout";
import { useHrSettings } from "./useHrSettings";

export default function HrOfferTemplateSettingsPage() {
  const { bundle, isLoading, error, refetch, updateBundle } = useHrSettings();
  const [form, setForm] = useState<IdCardConfig | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!bundle) return;
    setForm(bundle.company.idCardConfig);
  }, [bundle]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!bundle || !form) return;
    setIsSaving(true);
    setSuccessMessage(null);
    setActionError(null);
    try {
      const updated = await hrSettingsService.updateSettings({
        companyName: bundle.company.companyName,
        companyAddress: bundle.company.companyAddress,
        contactEmail: bundle.company.contactEmail,
        contactPhone: bundle.company.contactPhone,
        website: bundle.company.website,
        idCardConfig: form,
        onboardingChecklist: bundle.company.onboardingChecklist,
      });
      updateBundle(updated);
      setSuccessMessage("Offer policy defaults saved to database.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save offer policy defaults.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <HrSettingsShell
      title="Offer Letter Templates & Policy Defaults"
      description="Configure default offer approval rules, notice periods, and probation durations."
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      successMessage={successMessage}
      actionError={actionError}
    >
      {bundle && form && (
        <form onSubmit={handleSave} className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileSignature className="h-4 w-4 text-aim-teal" />
            <h2 className="text-sm font-semibold text-slate-900">Offer Policy Defaults</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Default Notice Period (Days)
              </label>
              <input
                type="number"
                min={0}
                max={180}
                required
                value={form.defaultNoticePeriodDays}
                onChange={(e) =>
                  setForm({ ...form, defaultNoticePeriodDays: Number(e.target.value) || 0 })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-aim-teal focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Default Probation Period (Months)
              </label>
              <input
                type="number"
                min={0}
                max={24}
                required
                value={form.defaultProbationMonths}
                onChange={(e) =>
                  setForm({ ...form, defaultProbationMonths: Number(e.target.value) || 0 })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-aim-teal focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.requireOfferApproval}
                  onChange={(e) => setForm({ ...form, requireOfferApproval: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-aim-teal focus:ring-aim-teal"
                />
                Require HR Manager / Admin approval before issuing offer letters
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-lg bg-aim-teal px-4 py-2 text-sm font-semibold text-white hover:bg-aim-teal/90 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {isSaving ? "Saving..." : "Save Offer Defaults"}
            </button>
          </div>
        </form>
      )}
    </HrSettingsShell>
  );
}
