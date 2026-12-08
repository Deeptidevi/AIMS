import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Edit2,
  FileSpreadsheet,
  History,
  Upload,
  X,
} from "lucide-react";
import { ApiClientError } from "../../../services/apiClient";
import {
  masterDataService,
  type HeaderPreviewResponse,
  type ImportBatchItem,
  type StagingRowItem,
} from "../masterDataService";

const TARGET_FIELDS: Array<{ key: string; label: string; required?: boolean }> = [
  { key: "companyName", label: "Company Name", required: true },
  { key: "contactName", label: "Contact Person", required: true },
  { key: "phone", label: "Phone" },
  { key: "email", label: "Email" },
  { key: "designation", label: "Designation" },
  { key: "sector", label: "Sector" },
  { key: "subSector", label: "Sub-Sector" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "dataSource", label: "Data Source" },
];

interface ImportStagingModalProps {
  isOpen: boolean;
  initialMode: "EXCEL" | "PASTE";
  onClose: () => void;
  onCommitted: (message: string) => void;
}

export function ImportStagingModal({
  isOpen,
  initialMode,
  onClose,
  onCommitted,
}: ImportStagingModalProps) {
  const [tab, setTab] = useState<"INPUT" | "PREVIEW" | "HISTORY">("INPUT");
  const [mode, setMode] = useState<"EXCEL" | "PASTE">(initialMode);
  const [fileName, setFileName] = useState("");
  const [fileBase64, setFileBase64] = useState("");
  const [sourceType, setSourceType] = useState<"EXCEL" | "CSV" | "PASTE">(initialMode);
  const [rawText, setRawText] = useState(
    "Company Name\tContact Person\tDesignation\tPhone\tEmail\tSector\tSub-Sector\tCity\tState\tData Source\n",
  );
  const [headerPreview, setHeaderPreview] = useState<HeaderPreviewResponse | null>(null);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [activeBatch, setActiveBatch] = useState<ImportBatchItem | null>(null);
  const [batches, setBatches] = useState<ImportBatchItem[]>([]);
  const [editingRow, setEditingRow] = useState<StagingRowItem | null>(null);
  const [editDraft, setEditDraft] = useState<Record<string, string>>({});
  const [markVerified, setMarkVerified] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setSourceType(initialMode);
    setTab("INPUT");
    setHeaderPreview(null);
    setActiveBatch(null);
    setEditingRow(null);
    setError(null);
    setFileName("");
    setFileBase64("");
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const loadHistory = async () => {
    setError(null);
    setIsBusy(true);
    try {
      const list = await masterDataService.listImportBatches();
      setBatches(list);
      setTab("HISTORY");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load import history");
    } finally {
      setIsBusy(false);
    }
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const lower = file.name.toLowerCase();
    const detectedType: "EXCEL" | "CSV" = lower.endsWith(".csv") ? "CSV" : "EXCEL";
    setSourceType(detectedType);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = async () => {
      const result = String(reader.result ?? "");
      setFileBase64(result);
      setIsBusy(true);
      try {
        const preview = await masterDataService.previewHeaders({
          sourceType: detectedType,
          fileName: file.name,
          fileBase64: result,
        });
        setHeaderPreview(preview);
        setColumnMapping(preview.suggestedMapping);
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : "Failed to inspect file headers");
      } finally {
        setIsBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePreviewPaste = async () => {
    setError(null);
    setIsBusy(true);
    try {
      const preview = await masterDataService.previewHeaders({
        sourceType: "PASTE",
        rawText,
      });
      setHeaderPreview(preview);
      setColumnMapping(preview.suggestedMapping);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to parse pasted rows");
    } finally {
      setIsBusy(false);
    }
  };

  const handleStage = async () => {
    setError(null);
    setIsBusy(true);
    try {
      const batch = await masterDataService.stageImport({
        sourceType,
        fileName: fileName || (mode === "PASTE" ? "Pasted Data" : undefined),
        ...(sourceType === "PASTE" ? { rawText } : { fileBase64 }),
        columnMapping,
      });
      setActiveBatch(batch);
      setTab("PREVIEW");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to stage import batch");
    } finally {
      setIsBusy(false);
    }
  };

  const openEditRow = (row: StagingRowItem) => {
    setEditingRow(row);
    setEditDraft({
      companyName: row.normalizedDataJson.companyName ?? "",
      contactName: row.normalizedDataJson.contactName ?? "",
      designation: row.normalizedDataJson.designation ?? "",
      phone: row.normalizedDataJson.phone ?? "",
      email: row.normalizedDataJson.email ?? "",
      sector: row.normalizedDataJson.sector ?? "",
      subSector: row.normalizedDataJson.subSector ?? "",
      city: row.normalizedDataJson.city ?? "",
      state: row.normalizedDataJson.state ?? "",
      dataSource: row.normalizedDataJson.dataSource ?? "",
    });
  };

  const handleSaveRowCorrection = async () => {
    if (!activeBatch || !editingRow) return;
    setError(null);
    setIsBusy(true);
    try {
      const res = await masterDataService.updateStagingRow(
        activeBatch.id,
        editingRow.id,
        Object.fromEntries(
          Object.entries(editDraft).map(([k, v]) => [k, v.trim() || null]),
        ),
      );
      setActiveBatch((prev) =>
        prev
          ? {
              ...prev,
              validRows: res.batch.validRows,
              invalidRows: res.batch.invalidRows,
              duplicateRows: res.batch.duplicateRows,
              stagingRows: prev.stagingRows?.map((r) =>
                r.id === res.row.id ? res.row : r,
              ),
            }
          : prev,
      );
      setEditingRow(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to update staged row");
    } finally {
      setIsBusy(false);
    }
  };

  const handleCommit = async () => {
    if (!activeBatch) return;
    setError(null);
    setIsBusy(true);
    try {
      const res = await masterDataService.commitImportBatch(activeBatch.id, markVerified);
      onCommitted(
        `Imported ${res.committedCount} valid record(s) into Master Data${
          res.invalidRows + res.duplicateRows > 0
            ? ` (${res.invalidRows} invalid, ${res.duplicateRows} duplicate skipped)`
            : ""
        }`,
      );
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to commit import");
    } finally {
      setIsBusy(false);
    }
  };

  const handleOpenHistoryBatch = async (batchId: string) => {
    setError(null);
    setIsBusy(true);
    try {
      const full = await masterDataService.getImportBatch(batchId);
      setActiveBatch(full);
      setTab("PREVIEW");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load batch");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            {mode === "EXCEL" ? (
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
            ) : (
              <ClipboardPaste className="h-5 w-5 text-aim-teal" />
            )}
            <div>
              <h2 id="import-modal-title" className="text-sm font-semibold text-slate-900">
                {mode === "EXCEL"
                  ? "Upload Excel / CSV — Staged Import"
                  : "Paste Tabular Data — Staged Import"}
              </h2>
              <p className="text-xs text-slate-500">
                Validate mandatory fields, detect duplicates, fix row errors, and commit transactionally.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadHistory()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <History className="h-3.5 w-3.5" />
              Import History
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {tab === "INPUT" && (
            <div className="space-y-4">
              {mode === "EXCEL" ? (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center hover:border-aim-teal hover:bg-teal-50/30">
                  <Upload className="h-7 w-7 text-aim-teal" />
                  <p className="mt-2 text-xs font-semibold text-slate-800">
                    {fileName ? `Selected: ${fileName}` : "Choose .xlsx or .csv file to upload"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Up to 2,000 rows per batch with full column mapping and duplicate detection
                  </p>
                  <input
                    type="file"
                    accept=".xlsx,.csv"
                    className="hidden"
                    onChange={(e) => void handleFileSelected(e.target.files?.[0])}
                  />
                </label>
              ) : (
                <div className="space-y-2">
                  <label
                    htmlFor="paste-data-textarea"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Paste spreadsheet rows (TSV from Excel/Sheets or CSV with header row)
                  </label>
                  <textarea
                    id="paste-data-textarea"
                    rows={7}
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-800 outline-none focus:border-aim-teal"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handlePreviewPaste()}
                    className="rounded-lg border border-aim-teal bg-teal-50 px-3 py-1.5 text-xs font-semibold text-aim-teal hover:bg-teal-100"
                  >
                    Parse & Map Columns
                  </button>
                </div>
              )}

              {headerPreview && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Column Mapping ({headerPreview.totalRows} rows detected)
                    </h3>
                    <span className="text-[11px] text-slate-500">
                      * Company Name & Contact Person + Phone/Email required
                    </span>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                    {TARGET_FIELDS.map((field) => (
                      <div key={field.key}>
                        <label className="block text-[11px] font-medium text-slate-700">
                          {field.label} {field.required ? "*" : ""}
                        </label>
                        <select
                          value={columnMapping[field.key] ?? ""}
                          onChange={(e) =>
                            setColumnMapping((prev) => ({
                              ...prev,
                              [field.key]: e.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                        >
                          <option value="">-- Unmapped --</option>
                          {headerPreview.headers.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleStage()}
                      className="rounded-lg bg-aim-teal px-4 py-1.5 text-xs font-semibold text-white hover:bg-aim-teal-hover disabled:opacity-60"
                    >
                      {isBusy ? "Validating..." : "Validate & Preview Rows"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "PREVIEW" && activeBatch && (
            <div className="space-y-4">
              {/* Summary Badges */}
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">Total Rows</p>
                  <p className="text-lg font-bold text-slate-900">{activeBatch.totalRows}</p>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-[11px] text-emerald-700">Valid Ready</p>
                  <p className="text-lg font-bold text-emerald-800">{activeBatch.validRows}</p>
                </div>
                <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                  <p className="text-[11px] text-red-700">Invalid (Editable)</p>
                  <p className="text-lg font-bold text-red-800">{activeBatch.invalidRows}</p>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <p className="text-[11px] text-amber-700">Duplicates</p>
                  <p className="text-lg font-bold text-amber-800">{activeBatch.duplicateRows}</p>
                </div>
              </div>

              {/* Inline Row Correction Form */}
              {editingRow && (
                <div className="space-y-3 rounded-xl border border-aim-teal bg-teal-50/40 p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-aim-navy">
                      Correct Row #{editingRow.rowNumber}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setEditingRow(null)}
                      className="text-xs text-slate-500 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    {TARGET_FIELDS.map((f) => (
                      <div key={f.key}>
                        <label className="block text-[10px] font-medium text-slate-600">
                          {f.label}
                        </label>
                        <input
                          value={editDraft[f.key] ?? ""}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSaveRowCorrection()}
                      className="rounded-lg bg-aim-teal px-3 py-1 text-xs font-semibold text-white hover:bg-aim-teal-hover"
                    >
                      Save & Re-validate Row
                    </button>
                  </div>
                </div>
              )}

              {/* Staged Rows Table */}
              <div className="max-h-72 overflow-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-slate-100 text-[10px] font-semibold uppercase text-slate-600">
                    <tr>
                      <th className="px-2.5 py-2">#</th>
                      <th className="px-2.5 py-2">Status</th>
                      <th className="px-2.5 py-2">Company</th>
                      <th className="px-2.5 py-2">Contact</th>
                      <th className="px-2.5 py-2">Phone</th>
                      <th className="px-2.5 py-2">Email</th>
                      <th className="px-2.5 py-2">Errors / Notes</th>
                      <th className="px-2.5 py-2">Fix</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(activeBatch.stagingRows ?? []).map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="px-2.5 py-1.5 font-mono text-[11px]">{row.rowNumber}</td>
                        <td className="px-2.5 py-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              row.validationStatus === "VALID" ||
                              row.validationStatus === "COMMITTED"
                                ? "bg-emerald-100 text-emerald-700"
                                : row.validationStatus === "DUPLICATE"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-red-100 text-red-700"
                            }`}
                          >
                            {row.validationStatus}
                          </span>
                        </td>
                        <td className="px-2.5 py-1.5 font-medium">
                          {row.normalizedDataJson.companyName ?? "—"}
                        </td>
                        <td className="px-2.5 py-1.5">
                          {row.normalizedDataJson.contactName ?? "—"}
                        </td>
                        <td className="px-2.5 py-1.5">{row.normalizedDataJson.phone ?? "—"}</td>
                        <td className="px-2.5 py-1.5">{row.normalizedDataJson.email ?? "—"}</td>
                        <td className="px-2.5 py-1.5 text-[11px] text-red-600">
                          {row.errorsJson?.join("; ") ?? "—"}
                        </td>
                        <td className="px-2.5 py-1.5">
                          {row.validationStatus !== "COMMITTED" && (
                            <button
                              type="button"
                              onClick={() => openEditRow(row)}
                              className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5 text-[11px] text-slate-700 hover:bg-slate-100"
                            >
                              <Edit2 className="h-3 w-3" />
                              Edit
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "HISTORY" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-900">Recent Import Batches</h3>
                <button
                  type="button"
                  onClick={() => setTab("INPUT")}
                  className="text-xs font-medium text-aim-teal hover:underline"
                >
                  Back to New Import
                </button>
              </div>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">File / Source</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Counts (Total / Valid / Comm.)</th>
                      <th className="px-3 py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {batches.map((b) => (
                      <tr key={b.id}>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {b.fileName ?? b.id}
                        </td>
                        <td className="px-3 py-2">{b.sourceType}</td>
                        <td className="px-3 py-2">{b.status}</td>
                        <td className="px-3 py-2">
                          {b.totalRows} / {b.validRows} / {b.committedRows}
                        </td>
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() => void handleOpenHistoryBatch(b.id)}
                            className="text-xs font-medium text-aim-teal hover:underline"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3">
          {tab === "PREVIEW" && activeBatch && activeBatch.status !== "COMMITTED" ? (
            <>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={markVerified}
                  onChange={(e) => setMarkVerified(e.target.checked)}
                  className="rounded border-slate-300 text-aim-teal"
                />
                Mark imported valid records as Verified
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab("INPUT")}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={isBusy || activeBatch.validRows === 0}
                  onClick={() => void handleCommit()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-aim-teal px-4 py-1.5 text-xs font-semibold text-white hover:bg-aim-teal-hover disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Commit {activeBatch.validRows} Valid Row(s)
                </button>
              </div>
            </>
          ) : (
            <div className="ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
