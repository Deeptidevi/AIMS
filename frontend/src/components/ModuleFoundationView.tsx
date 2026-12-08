import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Database, Layers, ShieldCheck } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { authService } from "../services/authService";

interface ModuleFoundationViewProps {
  moduleName: string;
  moduleKey: string;
  summary: string;
  plannedFeatures: string[];
  awaitingReferenceNote?: string;
}

export function ModuleFoundationView({
  moduleName,
  moduleKey,
  summary,
  plannedFeatures,
  awaitingReferenceNote,
}: ModuleFoundationViewProps) {
  const { session } = useAuth();
  const healthQuery = useQuery({
    queryKey: ["system-health"],
    queryFn: () => authService.checkHealth(),
    retry: false,
  });

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-gradient-to-r from-aim-navy via-aim-navy-light to-aim-teal p-5 text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-teal-100">
              <Layers className="h-3 w-3" />
              Phase 1 Foundation Ready — {moduleKey}
            </span>
            <h2 className="mt-2 text-xl font-bold">{moduleName}</h2>
            <p className="mt-1 max-w-2xl text-xs text-slate-200">{summary}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <ShieldCheck className="h-4 w-4 text-aim-teal" />
            Active Session Profile
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-900">
            {session?.activeRole.name ?? "Unknown"}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Signed in as {session?.user.email}
          </p>
        </div>

        <div className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Database className="h-4 w-4 text-aim-teal" />
            PostgreSQL / Neon Connectivity
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-900">
            {healthQuery.isLoading
              ? "Checking..."
              : healthQuery.data?.database.connected
                ? `Connected (${healthQuery.data.database.latencyMs} ms)`
                : "Not Connected (Configure .env)"}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Status: {healthQuery.data?.status ?? (healthQuery.isError ? "offline" : "checking")}
          </p>
        </div>

        <div className="rounded-xl border border-aim-border bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-aim-teal" />
            Module Implementation Phase
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-900">
            Awaiting Screenshot Audit
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {awaitingReferenceNote ??
              "Reference screenshots in /screenshots will lock final UI layout."}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-aim-border bg-white p-5 shadow-card">
        <h3 className="text-sm font-semibold text-slate-900">
          Planned Scope for {moduleName}
        </h3>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {plannedFeatures.map((feature) => (
            <li
              key={feature}
              className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-700"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-aim-teal" />
              {feature}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
