import { AlertCircle, Clock, ShieldCheck } from "lucide-react";

export type HrImplementationStatus = "NOT_IMPLEMENTED" | "PARTIALLY_IMPLEMENTED";

interface HrModuleStatusPageProps {
  title: string;
  group: string;
  status: HrImplementationStatus;
  description: string;
  requiredCapabilities: string[];
}

export function HrModuleStatusPage({
  title,
  group,
  status,
  description,
  requiredCapabilities,
}: HrModuleStatusPageProps) {
  const isPartial = status === "PARTIALLY_IMPLEMENTED";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {group}
            </p>
            <h1 className="mt-1 text-xl font-bold text-slate-900">{title}</h1>
            <p className="mt-2 text-sm text-slate-600">{description}</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              isPartial
                ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                : "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
            }`}
          >
            {isPartial ? (
              <>
                <Clock className="h-3.5 w-3.5" />
                Partially Implemented
              </>
            ) : (
              <>
                <AlertCircle className="h-3.5 w-3.5" />
                Not Implemented
              </>
            )}
          </span>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Required Scope & Verification Criteria
          </h2>
          <ul className="mt-3 space-y-2">
            {requiredCapabilities.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-aim-teal" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
