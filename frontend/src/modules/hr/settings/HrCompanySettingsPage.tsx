import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Building2, ImagePlus, Save, Trash2 } from "lucide-react";
import { hrSettingsService } from "./hrSettingsService";
import { HrSettingsShell } from "./HrSettingsLayout";
import { useHrSettings } from "./useHrSettings";

export default function HrCompanySettingsPage() {
  const { bundle, isLoading, error, refetch, updateBundle } = useHrSettings();
  const [companyName, setCompanyName] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!bundle) return;
    setCompanyName(bundle.company.companyName);
    setCompanyAddress(bundle.company.companyAddress);
    setContactEmail(bundle.company.contactEmail);
    setContactPhone(bundle.company.contactPhone);
    setWebsite(bundle.company.website ?? "");
  }, [bundle]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!bundle) return;
    setIsSaving(true);
    setSuccessMessage(null);
    setActionError(null);
    try {
      const updated = await hrSettingsService.updateSettings({
        companyName: companyName.trim(),
        companyAddress: companyAddress.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        website: website.trim() || null,
        idCardConfig: bundle.company.idCardConfig,
        onboardingChecklist: bundle.company.onboardingChecklist,
      });
      updateBundle(updated);
      setSuccessMessage("Company profile saved to database.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save company profile.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingLogo(true);
    setSuccessMessage(null);
    setActionError(null);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = String(reader.result ?? "");
          const parts = result.split(",");
          resolve(parts.length > 1 ? (parts[1] ?? "") : result);
        };
        reader.onerror = () => reject(new Error("Failed to read image file"));
        reader.readAsDataURL(file);
      });
      const mimeType =
        file.type === "image/png" || file.type === "image/jpeg" || file.type === "image/webp"
          ? file.type
          : "image/png";
      const updated = await hrSettingsService.uploadLogo({
        fileName: file.name,
        mimeType,
        fileBase64: base64,
      });
      updateBundle(updated);
      setSuccessMessage("Company logo uploaded to private vault.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to upload logo.");
    } finally {
      setIsUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDeleteLogo = async () => {
    setIsUploadingLogo(true);
    setSuccessMessage(null);
    setActionError(null);
    try {
      const updated = await hrSettingsService.deleteLogo();
      updateBundle(updated);
      setSuccessMessage("Company logo removed from private vault.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to remove logo.");
    } finally {
      setIsUploadingLogo(false);
    }
  };

  return (
    <HrSettingsShell
      title="Company Profile & Logo Vault"
      description="Manage organization details, private company logo storage, and view HR settings audit history."
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      successMessage={successMessage}
      actionError={actionError}
    >
      {bundle && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <form
              onSubmit={handleSave}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Building2 className="h-4 w-4 text-aim-teal" />
                <h2 className="text-sm font-semibold text-slate-900">Organization Details</h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Company Name
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-aim-teal focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Company Address
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={companyAddress}
                    onChange={(e) => setCompanyAddress(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-aim-teal focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-aim-teal focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-aim-teal focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Website (optional)
                  </label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://example.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-aim-teal focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-aim-teal px-4 py-2 text-sm font-semibold text-white hover:bg-aim-teal/90 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {isSaving ? "Saving..." : "Save Company Profile"}
                </button>
              </div>
            </form>

            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="border-b border-slate-100 pb-3 text-sm font-semibold text-slate-900">
                Private Logo Vault
              </h2>

              <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
                {bundle.company.hasLogo && bundle.company.logoUrl ? (
                  <img
                    src={bundle.company.logoUrl}
                    alt="Company logo"
                    className="max-h-24 max-w-full object-contain"
                  />
                ) : (
                  <p className="text-xs text-slate-500">No company logo uploaded</p>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleLogoUpload}
                className="hidden"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isUploadingLogo}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  {bundle.company.hasLogo ? "Replace Logo" : "Upload Logo"}
                </button>

                {bundle.company.hasLogo && (
                  <button
                    type="button"
                    disabled={isUploadingLogo}
                    onClick={handleDeleteLogo}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>

              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                <p className="font-semibold text-slate-700">Storage Status</p>
                <p className="mt-1">
                  Driver: <span className="font-mono">{bundle.integrations.storage.driver}</span> (
                  {bundle.integrations.storage.ready ? "Ready" : "Not Ready"})
                </p>
                <p className="mt-0.5 truncate">{bundle.integrations.storage.locationLabel}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="border-b border-slate-100 pb-3 text-sm font-semibold text-slate-900">
              Recent HR Settings Audit Log
            </h2>
            {bundle.recentAuditLogs.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No HR settings audit entries recorded yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {bundle.recentAuditLogs.map((entry) => (
                  <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <span className="font-semibold text-slate-800">{entry.action}</span>
                      <span className="mx-2 text-slate-300">|</span>
                      <span className="text-slate-600">{entry.summary}</span>
                    </div>
                    <div className="text-slate-500">
                      {entry.actor?.fullName ?? "System"} •{" "}
                      {new Date(entry.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </HrSettingsShell>
  );
}
