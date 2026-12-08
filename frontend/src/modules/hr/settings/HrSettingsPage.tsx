import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  CreditCard,
  History,
  ImagePlus,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import {
  hrSettingsService,
  type HrSettingsBundle,
  type IdCardConfig,
  type OnboardingChecklistItem,
  type PptCriterionItem,
} from "./hrSettingsService";

const HR_SETTINGS_QUERY_KEY = ["hr-settings"] as const;

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "/api/v1").replace(/\/$/, "");

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read selected file"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export default function HrSettingsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: HR_SETTINGS_QUERY_KEY,
    queryFn: () => hrSettingsService.getSettings(),
  });

  // Branding & ID card form state
  const [companyName, setCompanyName] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [idCardConfig, setIdCardConfig] = useState<IdCardConfig>({
    idPrefix: "AIM-EMP",
    primaryColor: "#0B1F3A",
    accentColor: "#0D9488",
    autoGenerateOnActivation: true,
    requireOfferApproval: true,
    defaultNoticePeriodDays: 30,
    defaultProbationMonths: 3,
    emergencyContactPhone: "+91-22-4000-0000",
    footerNote: "Authorized FundsRoom / AIM Employee ID — Valid while active.",
  });
  const [onboardingChecklist, setOnboardingChecklist] = useState<OnboardingChecklistItem[]>([]);

  // PPT criteria state
  const [pptCriteria, setPptCriteria] = useState<PptCriterionItem[]>([]);

  // HR_EXECUTIVE permission state
  const [execPermissions, setExecPermissions] = useState<string[]>([]);

  // UI feedback
  const [banner, setBanner] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [logoVersion, setLogoVersion] = useState(1);

  const hydrateFromBundle = (bundle: HrSettingsBundle) => {
    setCompanyName(bundle.company.companyName);
    setCompanyAddress(bundle.company.companyAddress);
    setContactEmail(bundle.company.contactEmail);
    setContactPhone(bundle.company.contactPhone);
    setWebsite(bundle.company.website ?? "");
    setIdCardConfig(bundle.company.idCardConfig);
    setOnboardingChecklist(bundle.company.onboardingChecklist);
    setPptCriteria(
      bundle.pptCriteria.items.map((item) => ({
        code: item.code,
        label: item.label,
        description: item.description ?? "",
        weightPercent: item.weightPercent,
        maxScore: item.maxScore,
        isActive: item.isActive,
        sortOrder: item.sortOrder,
      })),
    );
    setExecPermissions(bundle.hrExecutiveRole?.assignedPermissionCodes ?? []);
  };

  useEffect(() => {
    if (data) {
      hydrateFromBundle(data);
    }
  }, [data]);

  const activeWeightSum = useMemo(
    () =>
      pptCriteria
        .filter((item) => item.isActive)
        .reduce((sum, item) => sum + (Number(item.weightPercent) || 0), 0),
    [pptCriteria],
  );

  const activeCriteriaCount = useMemo(
    () => pptCriteria.filter((item) => item.isActive).length,
    [pptCriteria],
  );

  const applySuccess = (updated: HrSettingsBundle, message: string) => {
    queryClient.setQueryData(HR_SETTINGS_QUERY_KEY, updated);
    hydrateFromBundle(updated);
    setBanner({ type: "success", message });
  };

  const applyError = (err: unknown) => {
    const message = err instanceof Error ? err.message : "Operation failed. Please check inputs.";
    setBanner({ type: "error", message });
  };

  const saveSettingsMutation = useMutation({
    mutationFn: () =>
      hrSettingsService.updateSettings({
        companyName,
        companyAddress,
        contactEmail,
        contactPhone,
        website: website.trim() ? website.trim() : null,
        idCardConfig,
        onboardingChecklist,
      }),
    onSuccess: (updated) => applySuccess(updated, "HR company branding and onboarding defaults saved."),
    onError: applyError,
  });

  const uploadLogoMutation = useMutation({
    mutationFn: (payload: {
      fileName: string;
      mimeType: "image/png" | "image/jpeg" | "image/webp";
      fileBase64: string;
    }) => hrSettingsService.uploadLogo(payload),
    onSuccess: (updated) => {
      setLogoVersion((v) => v + 1);
      applySuccess(updated, "Company logo stored in private HR vault.");
    },
    onError: applyError,
  });

  const deleteLogoMutation = useMutation({
    mutationFn: () => hrSettingsService.deleteLogo(),
    onSuccess: (updated) => {
      setLogoVersion((v) => v + 1);
      applySuccess(updated, "Company logo removed from private HR vault.");
    },
    onError: applyError,
  });

  const savePptCriteriaMutation = useMutation({
    mutationFn: () => hrSettingsService.updatePptCriteria(pptCriteria),
    onSuccess: (updated) => applySuccess(updated, "PPT evaluation criteria and weightings saved."),
    onError: applyError,
  });

  const saveExecPermsMutation = useMutation({
    mutationFn: () => hrSettingsService.updateHrExecutivePermissions(execPermissions),
    onSuccess: (updated) => applySuccess(updated, "HR Executive RBAC permissions updated."),
    onError: applyError,
  });

  const handleLogoFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const allowed = ["image/png", "image/jpeg", "image/webp"] as const;
    if (!allowed.includes(file.type as (typeof allowed)[number])) {
      setBanner({ type: "error", message: "Logo must be PNG, JPEG, or WebP." });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setBanner({ type: "error", message: "Logo file must be 2 MB or smaller." });
      return;
    }

    try {
      const fileBase64 = await readFileAsBase64(file);
      uploadLogoMutation.mutate({
        fileName: file.name,
        mimeType: file.type as "image/png" | "image/jpeg" | "image/webp",
        fileBase64,
      });
    } catch (err) {
      applyError(err);
    }
  };

  const handleAddChecklistItem = () => {
    const nextIdx = onboardingChecklist.length + 1;
    setOnboardingChecklist((prev) => [
      ...prev,
      {
        code: `TASK_${nextIdx}`,
        title: "New Onboarding Task",
        category: "COMPLIANCE",
        isRequired: true,
        dueOffsetDays: 3,
      },
    ]);
  };

  const handleAddCriterion = () => {
    const nextOrder = pptCriteria.length + 1;
    setPptCriteria((prev) => [
      ...prev,
      {
        code: `CRITERION_${nextOrder}`,
        label: "New Evaluation Criterion",
        description: "",
        weightPercent: 0,
        maxScore: 10,
        isActive: true,
        sortOrder: nextOrder,
      },
    ]);
  };

  const toggleExecPermission = (code: string) => {
    setExecPermissions((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code],
    );
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-aim-teal border-t-transparent" />
          <span>Loading HR Settings from Neon...</span>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 text-rose-600" />
          <div>
            <h2 className="text-base font-semibold text-rose-900">Unable to load HR Settings</h2>
            <p className="mt-1 text-sm text-rose-700">
              {error instanceof Error ? error.message : "An unexpected error occurred."}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const totalAvailableHrPerms = data.hrExecutiveRole?.availableHrPermissions.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl border border-slate-200 bg-gradient-to-r from-[#0B1F3A] to-[#132F54] p-5 text-white shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              AIM HRMS Foundation
            </p>
            <h2 className="mt-1 text-xl font-bold">HR Settings &amp; Governance</h2>
            <p className="mt-1 text-sm text-slate-200">
              Configure company branding, private logo storage, PPT evaluation rubric weightings,
              onboarding defaults, and configurable HR Executive permissions.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-lg border border-white/15 bg-white/10 px-3 py-2">
              <p className="text-[11px] text-slate-300">Private Storage</p>
              <p className="mt-0.5 text-xs font-semibold text-white">
                {data.integrations.storage.driver.toUpperCase()} Vault
              </p>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/10 px-3 py-2">
              <p className="text-[11px] text-slate-300">Google OAuth</p>
              <p className="mt-0.5 text-xs font-semibold text-white">
                {data.integrations.googleOAuth.configured ? "Configured" : "Not Configured"}
              </p>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/10 px-3 py-2">
              <p className="text-[11px] text-slate-300">Active PPT Total</p>
              <p
                className={`mt-0.5 text-xs font-semibold ${
                  activeWeightSum === 100 ? "text-teal-300" : "text-amber-300"
                }`}
              >
                {activeWeightSum}% ({activeCriteriaCount} criteria)
              </p>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/10 px-3 py-2">
              <p className="text-[11px] text-slate-300">HR Executive Grants</p>
              <p className="mt-0.5 text-xs font-semibold text-white">
                {execPermissions.length} / {totalAvailableHrPerms}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            banner.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{banner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-medium underline opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Section 1: Company Branding + Private Logo Vault */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card xl:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-aim-teal">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Company Branding &amp; Contact Profile
                </h3>
                <p className="text-xs text-slate-500">
                  Used on official Offer Letters and Virtual Employee ID Cards.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="hr-company-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Company Name
              </label>
              <input
                id="hr-company-name"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-aim-teal focus:outline-none focus:ring-1 focus:ring-aim-teal"
              />
            </div>

            <div>
              <label
                htmlFor="hr-contact-email"
                className="block text-xs font-semibold text-slate-700"
              >
                HR Contact Email
              </label>
              <input
                id="hr-contact-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-aim-teal focus:outline-none focus:ring-1 focus:ring-aim-teal"
              />
            </div>

            <div>
              <label
                htmlFor="hr-contact-phone"
                className="block text-xs font-semibold text-slate-700"
              >
                HR Contact Phone
              </label>
              <input
                id="hr-contact-phone"
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-aim-teal focus:outline-none focus:ring-1 focus:ring-aim-teal"
              />
            </div>

            <div>
              <label htmlFor="hr-website" className="block text-xs font-semibold text-slate-700">
                Corporate Website
              </label>
              <input
                id="hr-website"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://fundsroom.in"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-aim-teal focus:outline-none focus:ring-1 focus:ring-aim-teal"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="hr-company-address"
                className="block text-xs font-semibold text-slate-700"
              >
                Registered Office Address
              </label>
              <textarea
                id="hr-company-address"
                rows={2}
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-aim-teal focus:outline-none focus:ring-1 focus:ring-aim-teal"
              />
            </div>
          </div>
        </div>

        {/* Private Logo Storage Vault */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <div>
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">Company Logo Vault</h3>
                <p className="text-xs text-slate-500">Private authenticated asset stream</p>
              </div>
            </div>

            <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
              {data.company.hasLogo && data.company.logoUrl ? (
                <img
                  src={`${API_BASE_URL}/hr/settings/logo?v=${logoVersion}`}
                  alt="Company branding logo"
                  className="max-h-28 max-w-full object-contain"
                />
              ) : (
                <div className="text-center">
                  <ImagePlus className="mx-auto h-7 w-7 text-slate-400" />
                  <p className="mt-1.5 text-xs font-medium text-slate-600">No logo uploaded</p>
                  <p className="text-[11px] text-slate-400">PNG, JPEG, or WebP up to 2 MB</p>
                </div>
              )}
            </div>

            <p className="mt-3 text-[11px] text-slate-500">
              Vault: <span className="font-medium text-slate-700">{data.integrations.storage.locationLabel}</span>.
              Files are never placed in public web folders.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-aim-teal px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-700">
              <ImagePlus className="h-3.5 w-3.5" />
              <span>{uploadLogoMutation.isPending ? "Uploading..." : "Upload Logo"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void handleLogoFileChange(e)}
                disabled={uploadLogoMutation.isPending}
                className="sr-only"
              />
            </label>

            {data.company.hasLogo && (
              <button
                type="button"
                onClick={() => deleteLogoMutation.mutate()}
                disabled={deleteLogoMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                Remove
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: ID Card & Onboarding Defaults */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Virtual ID Card, Offer Governance &amp; Onboarding Defaults
              </h3>
              <p className="text-xs text-slate-500">
                Controls ID card issuance rules, offer approval enforcement, and default onboarding tasks.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => saveSettingsMutation.mutate()}
            disabled={saveSettingsMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-aim-teal px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saveSettingsMutation.isPending ? "Saving..." : "Save Company & Onboarding Settings"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="hr-id-prefix" className="block text-xs font-semibold text-slate-700">
              Employee ID Card Prefix
            </label>
            <input
              id="hr-id-prefix"
              type="text"
              value={idCardConfig.idPrefix}
              onChange={(e) =>
                setIdCardConfig((prev) => ({ ...prev, idPrefix: e.target.value.toUpperCase() }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-aim-teal focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="hr-primary-color"
              className="block text-xs font-semibold text-slate-700"
            >
              ID Card Primary Color
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                value={idCardConfig.primaryColor}
                onChange={(e) =>
                  setIdCardConfig((prev) => ({ ...prev, primaryColor: e.target.value }))
                }
                aria-label="Primary color picker"
                className="h-9 w-11 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
              />
              <input
                id="hr-primary-color"
                type="text"
                value={idCardConfig.primaryColor}
                onChange={(e) =>
                  setIdCardConfig((prev) => ({ ...prev, primaryColor: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-xs text-slate-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="hr-accent-color" className="block text-xs font-semibold text-slate-700">
              ID Card Accent Color
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                value={idCardConfig.accentColor}
                onChange={(e) =>
                  setIdCardConfig((prev) => ({ ...prev, accentColor: e.target.value }))
                }
                aria-label="Accent color picker"
                className="h-9 w-11 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
              />
              <input
                id="hr-accent-color"
                type="text"
                value={idCardConfig.accentColor}
                onChange={(e) =>
                  setIdCardConfig((prev) => ({ ...prev, accentColor: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-xs text-slate-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="hr-emergency-phone"
              className="block text-xs font-semibold text-slate-700"
            >
              ID Card Emergency Phone
            </label>
            <input
              id="hr-emergency-phone"
              type="text"
              value={idCardConfig.emergencyContactPhone}
              onChange={(e) =>
                setIdCardConfig((prev) => ({ ...prev, emergencyContactPhone: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="hr-notice-days" className="block text-xs font-semibold text-slate-700">
              Default Notice Period (Days)
            </label>
            <input
              id="hr-notice-days"
              type="number"
              min={0}
              max={180}
              value={idCardConfig.defaultNoticePeriodDays}
              onChange={(e) =>
                setIdCardConfig((prev) => ({
                  ...prev,
                  defaultNoticePeriodDays: Number(e.target.value) || 0,
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="hr-probation-months"
              className="block text-xs font-semibold text-slate-700"
            >
              Default Probation (Months)
            </label>
            <input
              id="hr-probation-months"
              type="number"
              min={0}
              max={24}
              value={idCardConfig.defaultProbationMonths}
              onChange={(e) =>
                setIdCardConfig((prev) => ({
                  ...prev,
                  defaultProbationMonths: Number(e.target.value) || 0,
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="hr-footer-note" className="block text-xs font-semibold text-slate-700">
              ID Card Footer Note
            </label>
            <input
              id="hr-footer-note"
              type="text"
              value={idCardConfig.footerNote}
              onChange={(e) =>
                setIdCardConfig((prev) => ({ ...prev, footerNote: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-800">
            <input
              type="checkbox"
              checked={idCardConfig.requireOfferApproval}
              onChange={(e) =>
                setIdCardConfig((prev) => ({ ...prev, requireOfferApproval: e.target.checked }))
              }
              className="h-4 w-4 rounded border-slate-300 text-aim-teal focus:ring-aim-teal"
            />
            Enforce formal Offer Approval before sending Offer Letters
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-800">
            <input
              type="checkbox"
              checked={idCardConfig.autoGenerateOnActivation}
              onChange={(e) =>
                setIdCardConfig((prev) => ({
                  ...prev,
                  autoGenerateOnActivation: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-slate-300 text-aim-teal focus:ring-aim-teal"
            />
            Auto-generate Virtual Employee ID Card on Employee Activation
          </label>
        </div>

        {/* Onboarding Checklist Template Table */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Default Onboarding Checklist Templates ({onboardingChecklist.length})
            </h4>
            <button
              type="button"
              onClick={handleAddChecklistItem}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Checklist Item
            </button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2">Code</th>
                  <th className="px-3 py-2">Task Title</th>
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">Due Offset (Days)</th>
                  <th className="px-3 py-2 text-center">Required</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {onboardingChecklist.map((item, idx) => (
                  <tr key={`${item.code}-${idx}`}>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={item.code}
                        onChange={(e) => {
                          const next = [...onboardingChecklist];
                          next[idx] = { ...item, code: e.target.value.toUpperCase() };
                          setOnboardingChecklist(next);
                        }}
                        className="w-32 rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => {
                          const next = [...onboardingChecklist];
                          next[idx] = { ...item, title: e.target.value };
                          setOnboardingChecklist(next);
                        }}
                        className="w-full min-w-[200px] rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={item.category}
                        onChange={(e) => {
                          const next = [...onboardingChecklist];
                          next[idx] = {
                            ...item,
                            category: e.target.value as OnboardingChecklistItem["category"],
                          };
                          setOnboardingChecklist(next);
                        }}
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        <option value="DOCUMENTS">DOCUMENTS</option>
                        <option value="PAYROLL">PAYROLL</option>
                        <option value="IT">IT</option>
                        <option value="TRAINING">TRAINING</option>
                        <option value="COMPLIANCE">COMPLIANCE</option>
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        max={90}
                        value={item.dueOffsetDays}
                        onChange={(e) => {
                          const next = [...onboardingChecklist];
                          next[idx] = { ...item, dueOffsetDays: Number(e.target.value) || 0 };
                          setOnboardingChecklist(next);
                        }}
                        className="w-20 rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={item.isRequired}
                        onChange={(e) => {
                          const next = [...onboardingChecklist];
                          next[idx] = { ...item, isRequired: e.target.checked };
                          setOnboardingChecklist(next);
                        }}
                        className="h-4 w-4 rounded border-slate-300 text-aim-teal"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        disabled={onboardingChecklist.length <= 1}
                        onClick={() =>
                          setOnboardingChecklist((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                        title="Remove checklist item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 3: PPT Evaluation Criteria (Weight Sum = 100%) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-aim-teal">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                PPT Round Evaluation Criteria &amp; Weightings
              </h3>
              <p className="text-xs text-slate-500">
                Active criteria weightings must total exactly 100% before saving.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              data-testid="ppt-weight-total"
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                activeWeightSum === 100
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              Active Total: {activeWeightSum}%
            </span>

            <button
              type="button"
              onClick={handleAddCriterion}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Criterion
            </button>

            <button
              type="button"
              onClick={() => savePptCriteriaMutation.mutate()}
              disabled={
                savePptCriteriaMutation.isPending ||
                activeCriteriaCount === 0 ||
                activeWeightSum !== 100
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-aim-teal px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {savePptCriteriaMutation.isPending ? "Saving..." : "Save PPT Criteria"}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2">Code</th>
                <th className="px-3 py-2">Criterion Label</th>
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2">Weight (%)</th>
                <th className="px-3 py-2">Max Score</th>
                <th className="px-3 py-2">Order</th>
                <th className="px-3 py-2 text-center">Active</th>
                <th className="px-3 py-2 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {pptCriteria.map((criterion, idx) => (
                <tr key={`${criterion.code}-${idx}`}>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      aria-label={`Criterion code ${idx + 1}`}
                      value={criterion.code}
                      onChange={(e) => {
                        const next = [...pptCriteria];
                        next[idx] = { ...criterion, code: e.target.value.toUpperCase() };
                        setPptCriteria(next);
                      }}
                      className="w-36 rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      aria-label={`Criterion label ${idx + 1}`}
                      value={criterion.label}
                      onChange={(e) => {
                        const next = [...pptCriteria];
                        next[idx] = { ...criterion, label: e.target.value };
                        setPptCriteria(next);
                      }}
                      className="w-48 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={criterion.description ?? ""}
                      onChange={(e) => {
                        const next = [...pptCriteria];
                        next[idx] = { ...criterion, description: e.target.value };
                        setPptCriteria(next);
                      }}
                      className="w-full min-w-[200px] rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      aria-label={`Weight percent ${criterion.code}`}
                      value={criterion.weightPercent}
                      onChange={(e) => {
                        const next = [...pptCriteria];
                        next[idx] = {
                          ...criterion,
                          weightPercent: Number(e.target.value) || 0,
                        };
                        setPptCriteria(next);
                      }}
                      className="w-20 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={criterion.maxScore}
                      onChange={(e) => {
                        const next = [...pptCriteria];
                        next[idx] = {
                          ...criterion,
                          maxScore: Number(e.target.value) || 10,
                        };
                        setPptCriteria(next);
                      }}
                      className="w-20 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={criterion.sortOrder}
                      onChange={(e) => {
                        const next = [...pptCriteria];
                        next[idx] = {
                          ...criterion,
                          sortOrder: Number(e.target.value) || 0,
                        };
                        setPptCriteria(next);
                      }}
                      className="w-16 rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={criterion.isActive}
                      onChange={(e) => {
                        const next = [...pptCriteria];
                        next[idx] = { ...criterion, isActive: e.target.checked };
                        setPptCriteria(next);
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-aim-teal"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      disabled={pptCriteria.length <= 1}
                      onClick={() => setPptCriteria((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 4: Configurable HR_EXECUTIVE RBAC Matrix */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                HR Executive Permission Matrix
              </h3>
              <p className="text-xs text-slate-500">
                Configure granular <code className="rounded bg-slate-100 px-1">hr:*</code>{" "}
                capabilities for the <code className="rounded bg-slate-100 px-1">HR_EXECUTIVE</code>{" "}
                profile. Sales and system administration permissions are never assignable here.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => saveExecPermsMutation.mutate()}
            disabled={saveExecPermsMutation.isPending || !data.hrExecutiveRole}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
          >
            <KeyRound className="h-3.5 w-3.5" />
            {saveExecPermsMutation.isPending ? "Updating..." : "Save HR Executive Permissions"}
          </button>
        </div>

        {data.hrExecutiveRole ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {data.hrExecutiveRole.availableHrPermissions.map((perm) => {
              const checked = execPermissions.includes(perm.code);
              return (
                <label
                  key={perm.code}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition ${
                    checked
                      ? "border-aim-teal/60 bg-teal-50/40"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleExecPermission(perm.code)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-aim-teal focus:ring-aim-teal"
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-slate-900">{perm.code}</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {perm.description ?? `${perm.resource}:${perm.action}`}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-500">HR_EXECUTIVE role was not found.</p>
        )}
      </section>

      {/* Section 5: Security & Audit Log */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <History className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Recent HR Settings &amp; RBAC Audit Trail
            </h3>
            <p className="text-xs text-slate-500">
              Token encryption mode: {data.integrations.tokenEncryption.mode}
            </p>
          </div>
        </div>

        {data.recentAuditLogs.length === 0 ? (
          <p className="text-xs text-slate-500">No HR Settings audit records recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2">Timestamp</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Summary</th>
                  <th className="px-3 py-2">Actor / Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {data.recentAuditLogs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                      {new Date(entry.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] font-semibold text-slate-800">
                      {entry.action}
                    </td>
                    <td className="px-3 py-2 text-slate-700">{entry.summary}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                      {entry.actor ? entry.actor.fullName : "System"}
                      {entry.activeRole ? ` (${entry.activeRole.code})` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
