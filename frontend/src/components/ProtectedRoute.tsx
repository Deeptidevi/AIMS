import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
  requiredPermission?: {
    resource: string;
    action: string;
  };
}

export function ProtectedRoute({ children, requiredPermission }: ProtectedRouteProps) {
  const { isLoading, isAuthenticated, hasPermission } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-aim-surface">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-aim-teal border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (
    requiredPermission &&
    !hasPermission(requiredPermission.resource, requiredPermission.action)
  ) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-md rounded-xl border border-amber-200 bg-white p-6 text-center shadow-card">
          <h2 className="text-lg font-semibold text-slate-900">Access Restricted</h2>
          <p className="mt-2 text-sm text-slate-600">
            Your active profile does not currently grant{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              {requiredPermission.resource}:{requiredPermission.action}
            </code>
            . Switch to an authorized profile or contact an administrator.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
