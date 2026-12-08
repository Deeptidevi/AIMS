import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { LoginFormValues } from "../schemas/auth";
import { ApiClientError } from "../services/apiClient";
import { authService } from "../services/authService";
import type { AuthSessionProfile } from "../types/auth";

interface AuthContextValue {
  session: AuthSessionProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (values: LoginFormValues) => Promise<AuthSessionProfile>;
  logout: () => Promise<void>;
  switchProfile: (roleId: string) => Promise<AuthSessionProfile>;
  refreshSession: () => Promise<void>;
  hasPermission: (resource: string, action: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSessionProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const profile = await authService.me();
      setSession(profile);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setSession(null);
      } else {
        setSession(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (values: LoginFormValues) => {
    const profile = await authService.login(values);
    setSession(profile);
    return profile;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setSession(null);
    }
  }, []);

  const switchProfile = useCallback(async (roleId: string) => {
    const updated = await authService.switchProfile({ roleId });
    setSession(updated);
    return updated;
  }, []);

  const hasPermission = useCallback(
    (resource: string, action: string) => {
      if (!session) return false;
      return session.permissions.some(
        (p) =>
          (p.resource === resource && (p.action === action || p.action === "manage")) ||
          (p.resource === "*" && p.action === "manage"),
      );
    },
    [session],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isLoading,
      isAuthenticated: Boolean(session),
      login,
      logout,
      switchProfile,
      refreshSession,
      hasPermission,
    }),
    [session, isLoading, login, logout, switchProfile, refreshSession, hasPermission],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
