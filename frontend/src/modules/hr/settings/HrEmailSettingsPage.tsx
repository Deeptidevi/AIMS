import { Mail, ShieldCheck } from "lucide-react";
import { HrSettingsShell } from "./HrSettingsLayout";
import { useHrSettings } from "./useHrSettings";

export default function HrEmailSettingsPage() {
  const { bundle, isLoading, error, refetch } = useHrSettings();

  return (
    <HrSettingsShell
      title="Gmail Integration & Email Configuration"
      description="Inspect Google OAuth readiness, token encryption mode, and email integration status."
      isLoading={isLoading}
      error={error}
      onRetry={() => void refetch()}
    >
      {bundle && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Mail className="h-4 w-4 text-aim-teal" />
              <h2 className="text-sm font-semibold text-slate-900">Google OAuth / Gmail Status</h2>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  OAuth Configuration
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {bundle.integrations.googleOAuth.configured ? "Configured" : "Not Configured"}
                </p>
                <p className="mt-1 break-all text-xs text-slate-600">
                  Redirect URI: {bundle.integrations.googleOAuth.redirectUri ?? "Not set"}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-aim-teal" />
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Token Encryption
                  </p>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {bundle.integrations.tokenEncryption.configured ? "Enabled" : "Not Configured"}
                </p>
                <p className="mt-1 font-mono text-xs text-slate-600">
                  Mode: {bundle.integrations.tokenEncryption.mode}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </HrSettingsShell>
  );
}
