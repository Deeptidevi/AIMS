import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ClipboardList, Plus, Presentation, Save, Trash2 } from "lucide-react";
import {
  hrSettingsService,
  type OnboardingChecklistItem,
  type PptCriterionItem,
} from "./hrSettingsService";
import { HrSettingsShell } from "./HrSettingsLayout";
import { useHrSettings } from "./useHrSettings";

export default function HrOnboardingSettingsPage() {
  const { bundle, isLoading, error, refetch, updateBundle } = useHrSettings();
  const [checklist, setChecklist] = useState<OnboardingChecklistItem[]>([]);
  const [pptCriteria, setPptCriteria] = useState<PptCriterionItem[]>([]);
  const [isSavingChecklist, setIsSavingChecklist] = useState(false);
  const [isSavingPpt, setIsSavingPpt] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!bundle) return;
    setChecklist(bundle.company.onboardingChecklist);
    setPptCriteria(bundle.pptCriteria.items);
  }, [bundle]);

  const activeWeightSum = useMemo(
    () =>
      pptCriteria
        .filter((item) => item.isActive)
        .reduce((sum, item) => sum + Number(item.weightPercent || 0), 0),
    [pptCriteria],
  );

  const handleAddChecklistItem = () => {
    const idx = checklist.length + 1;
    setChecklist((prev) => [
      ...prev,
      {
        code: `TASK_${idx}`,
        title: "",
        category: "DOCUMENTS",
        isRequired: true,
        dueOffsetDays: 0,
      },
    ]);
  };

  const handleRemoveChecklistItem = (index: number) => {
    setChecklist((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveChecklist = async (e: FormEvent) => {
    e.preventDefault();
    if (!bundle) return;
    setIsSavingChecklist(true);
    setSuccessMessage(null);
    setActionError(null);
    try {
      const updated = await hrSettingsService.updateSettings({
        companyName: bundle.company.companyName,
        companyAddress: bundle.company.companyAddress,
        contactEmail: bundle.company.contactEmail,
        contactPhone: bundle.company.contactPhone,
        website: bundle.company.website,
        idCardConfig: bundle.company.idCardConfig,
        onboardingChecklist: checklist,
      });
      updateBundle(updated);
      setSuccessMessage("Onboarding checklist template saved to database.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save onboarding template.");
    } finally {
      setIsSavingChecklist(false);
    }
  };

  const handleSavePpt = async (e: FormEvent) => {
    e.preventDefault();
    if (activeWeightSum !== 100) {
      setActionError(`Active PPT rubric weights must sum to 100% (currently ${activeWeightSum}%).`);
      return;
    }
    setIsSavingPpt(true);
    setSuccessMessage(null);
    setActionError(null);
    try {
      const updated = await hrSettingsService.updatePptCriteria(pptCriteria);
      updateBundle(updated);
      setSuccessMessage("PPT assessment rubric saved to database.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save PPT rubric.");
    } finally {
      setIsSavingPpt(false);
    }
  };

  return (
    <HrSettingsShell
      title="Onboarding Templates & Assessment Rubric"
      description="Configure standard employee onboarding checklist tasks and PPT assessment rubric weightings."
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      successMessage={successMessage}
      actionError={actionError}
    >
      {bundle && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveChecklist}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-aim-teal" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Onboarding Checklist Template ({checklist.length} items)
                </h2>
              </div>
              <button
                type="button"
                onClick={handleAddChecklistItem}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </button>
            </div>

            {checklist.length === 0 ? (
              <p className="text-sm text-slate-500">No onboarding checklist items configured.</p>
            ) : (
              <div className="space-y-3">
                {checklist.map((item, idx) => (
                  <div
                    key={`${item.code}-${idx}`}
                    className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-600">Code</label>
                      <input
                        type="text"
                        required
                        value={item.code}
                        onChange={(e) => {
                          const next = [...checklist];
                          next[idx] = { ...item, code: e.target.value };
                          setChecklist(next);
                        }}
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-medium text-slate-600">Title</label>
                      <input
                        type="text"
                        required
                        value={item.title}
                        onChange={(e) => {
                          const next = [...checklist];
                          next[idx] = { ...item, title: e.target.value };
                          setChecklist(next);
                        }}
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-600">Category</label>
                      <select
                        value={item.category}
                        onChange={(e) => {
                          const next = [...checklist];
                          next[idx] = {
                            ...item,
                            category: e.target.value as OnboardingChecklistItem["category"],
                          };
                          setChecklist(next);
                        }}
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
                      >
                        <option value="DOCUMENTS">DOCUMENTS</option>
                        <option value="PAYROLL">PAYROLL</option>
                        <option value="IT">IT</option>
                        <option value="TRAINING">TRAINING</option>
                        <option value="COMPLIANCE">COMPLIANCE</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-600">Due (Days)</label>
                      <input
                        type="number"
                        value={item.dueOffsetDays}
                        onChange={(e) => {
                          const next = [...checklist];
                          next[idx] = { ...item, dueOffsetDays: Number(e.target.value) || 0 };
                          setChecklist(next);
                        }}
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex items-end justify-between gap-2 sm:col-span-2">
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={item.isRequired}
                          onChange={(e) => {
                            const next = [...checklist];
                            next[idx] = { ...item, isRequired: e.target.checked };
                            setChecklist(next);
                          }}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-aim-teal"
                        />
                        Required
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveChecklistItem(idx)}
                        className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                        aria-label={`Remove ${item.title || item.code}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isSavingChecklist}
                className="inline-flex items-center gap-2 rounded-lg bg-aim-teal px-4 py-2 text-sm font-semibold text-white hover:bg-aim-teal/90 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {isSavingChecklist ? "Saving..." : "Save Onboarding Template"}
              </button>
            </div>
          </form>

          <form
            onSubmit={handleSavePpt}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Presentation className="h-4 w-4 text-aim-teal" />
                <h2 className="text-sm font-semibold text-slate-900">PPT Assessment Rubric</h2>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  activeWeightSum === 100
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                Active Weight Sum: {activeWeightSum}%
              </span>
            </div>

            <div className="space-y-2">
              {pptCriteria.map((criterion, idx) => (
                <div
                  key={criterion.code}
                  className="grid items-center gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-5">
                    <p className="text-sm font-medium text-slate-900">{criterion.label}</p>
                    <p className="text-xs text-slate-500">{criterion.code}</p>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600">Weight (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={criterion.weightPercent}
                      onChange={(e) => {
                        const next = [...pptCriteria];
                        next[idx] = { ...criterion, weightPercent: Number(e.target.value) || 0 };
                        setPptCriteria(next);
                      }}
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600">Max Score</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={criterion.maxScore}
                      onChange={(e) => {
                        const next = [...pptCriteria];
                        next[idx] = { ...criterion, maxScore: Number(e.target.value) || 1 };
                        setPptCriteria(next);
                      }}
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-end sm:col-span-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={criterion.isActive}
                        onChange={(e) => {
                          const next = [...pptCriteria];
                          next[idx] = { ...criterion, isActive: e.target.checked };
                          setPptCriteria(next);
                        }}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-aim-teal"
                      />
                      Active
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isSavingPpt || activeWeightSum !== 100}
                className="inline-flex items-center gap-2 rounded-lg bg-aim-teal px-4 py-2 text-sm font-semibold text-white hover:bg-aim-teal/90 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {isSavingPpt ? "Saving..." : "Save PPT Rubric"}
              </button>
            </div>
          </form>
        </div>
      )}
    </HrSettingsShell>
  );
}
