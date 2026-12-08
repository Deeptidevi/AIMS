import type { LoginFormValues } from "../schemas/auth";
import type { AuthSessionProfile } from "../types/auth";
import { apiRequest } from "./apiClient";

export interface HealthResponse {
  status: "ok" | "degraded";
  service: string;
  timestamp: string;
  uptimeSeconds: number;
  database: {
    connected: boolean;
    latencyMs: number;
    error?: string;
  };
}

export const authService = {
  login(values: LoginFormValues) {
    return apiRequest<AuthSessionProfile>("/auth/login", {
      method: "POST",
      body: values,
    });
  },

  logout() {
    return apiRequest<{ message: string }>("/auth/logout", {
      method: "POST",
    });
  },

  me() {
    return apiRequest<AuthSessionProfile>("/auth/me", {
      method: "GET",
    });
  },

  switchProfile(input: { roleId?: string; roleCode?: string }) {
    return apiRequest<AuthSessionProfile>("/auth/switch-profile", {
      method: "POST",
      body: input,
    });
  },

  changePassword(input: { currentPassword: string; newPassword: string }) {
    return apiRequest<{ mustChangePassword: boolean }>("/auth/change-password", {
      method: "POST",
      body: input,
    });
  },

  async checkHealth(): Promise<HealthResponse> {
    const base = (import.meta.env.VITE_API_BASE_URL ?? "/api/v1").replace(/\/v1\/?$/, "");
    const res = await fetch(`${base}/health`, { credentials: "include" });
    return (await res.json()) as HealthResponse;
  },
};
