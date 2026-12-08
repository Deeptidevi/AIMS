import { useEffect, useState, type FormEvent } from "react";
import { IdCard, Save } from "lucide-react";
import { hrSettingsService, type IdCardConfig } from "./hrSettingsService";
import { HrSettingsShell } from "./HrSettingsLayout";
import { useHrSettings } from "./useHrSettings";

export default function HrIdCardSettingsPage() {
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
      setSuccessMessage("ID card configuration saved to database.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save ID card settings.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <HrSettingsShell
      title="ID Card Configuration"
      description="Configure employee ID prefix, card branding colors, emergency contact, and issuance behavior."
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      successMessage={successMessage}
      actionError={actionError}
    >
      {bundle && form && (
        <form onSubmit={handleSave} className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <IdCard className="h-4 w-4 text-aim-teal" />
            <h2 className="text-sm font-semibold text-slate-900">ID Card Branding & Defaults</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Employee ID Prefix</label>
              <input
                type="text"
                required
                value={form.idPrefix}
                onChange={(e) => setForm({ ...form, idPrefix: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-aim-teal focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Emergency Contact Phone</label>
              <input
                type="text"
                required
                value={form.emergencyContactPhone}
                onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-aim-teal focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Primary Color</label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={form.primaryColor}
                  onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                  className="h-9 w-12 cursor-pointer rounded border border-slate-300"
                />
                <input
                  type="text"
                  required
                  value={form.primaryColor}
                  onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-aim-teal focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Accent Color</label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={form.accentColor}
                  onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                  className="h-9 w-12 cursor-pointer rounded border border-slate-300"
                />
                <input
                  type="text"
                  required
                  value={form.accentColor}
                  onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-aim-teal focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Card Footer Note</label>
              <input
                type="text"
                value={form.footerNote}
                onChange={(e) => setForm({ ...form, footerNote: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-aim-teal focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.autoGenerateOnActivation}
                  onChange={(e) => setForm({ ...form, autoGenerateOnActivation: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-aim-teal focus:ring-aim-teal"
                />
                Automatically generate employee ID card upon employee activation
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
              {isSaving ? "Saving..." : "Save ID Card Settings"}
            </button>
          </div>
        </form>
      )}
    </HrSettingsShell>
  );
}
