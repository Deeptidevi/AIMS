import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../App";
import { AuthProvider } from "../contexts/AuthContext";
import { authService } from "../services/authService";
import type { AuthSessionProfile } from "../types/auth";

vi.mock("../services/authService", () => ({
  authService: {
    me: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    switchProfile: vi.fn(),
    checkHealth: vi.fn(),
  },
}));

const mockProfile: AuthSessionProfile = {
  user: {
    id: "u1",
    email: "admin@fundsroom.in",
    fullName: "FundsRoom Operations Admin",
    designation: "Operations Lead",
    phone: null,
    isActive: true,
  },
  activeRole: {
    id: "r1",
    code: "OPERATIONS_ADMIN",
    name: "Operations Admin",
    description: "Full access",
  },
  availableRoles: [
    {
      id: "r1",
      code: "OPERATIONS_ADMIN",
      name: "Operations Admin",
      description: "Full access",
      isDefault: true,
    },
    {
      id: "r2",
      code: "CALLER_EXECUTIVE",
      name: "Caller Executive",
      description: "Caller access",
      isDefault: false,
    },
  ],
  permissions: [
    { code: "system:manage", resource: "*", action: "manage" },
  ],
  expiresAt: new Date(Date.now() + 3600_000).toISOString(),
};

function renderApp(initialEntries: string[] = ["/"]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("Phase 1 Frontend Shell — Auth, Protected Routes & Navigation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authService.checkHealth).mockResolvedValue({
      status: "ok",
      service: "aim-sales-journey-backend",
      timestamp: new Date().toISOString(),
      uptimeSeconds: 10,
      database: { connected: true, latencyMs: 2.1 },
    });
  });

  it("redirects unauthenticated user to /login and validates login form", async () => {
    vi.mocked(authService.me).mockRejectedValue(new Error("Unauthorized"));
    const user = userEvent.setup();

    renderApp(["/"]);

    expect(await screen.findByText(/sign in to your account/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
  });

  it("renders sidebar branding, active profile card, 10 ordered nav items, and profile switcher", async () => {
    vi.mocked(authService.me).mockResolvedValue(mockProfile);
    vi.mocked(authService.switchProfile).mockResolvedValue({
      ...mockProfile,
      activeRole: {
        id: "r2",
        code: "CALLER_EXECUTIVE",
        name: "Caller Executive",
        description: "Caller access",
      },
    });

    const user = userEvent.setup();
    renderApp(["/master-data"]);

    expect(await screen.findByText("Sales Journey", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText("Fundsroom Operations")).toBeInTheDocument();
    expect(screen.getByText("FundsRoom Operations Admin")).toBeInTheDocument();
    expect(screen.getByText("Operations Lead")).toBeInTheDocument();

    const expectedNavLabels = [
      "Master Dashboard",
      "Master Data",
      "Content Table",
      "Targets",
      "Lead / D1",
      "C1 — Connect",
      "C2 — Clarity",
      "C3 — Collaboration",
      "C4 — Customer",
      "Caller Profile",
    ];

    const nav = screen.getByRole("navigation", { name: /workspace navigation/i });
    const links = Array.from(nav.querySelectorAll("a")).map((a) => a.textContent?.trim());
    expect(links).toEqual(expectedNavLabels);

    // Switch profile flow
    await user.click(screen.getByRole("button", { name: /switch profile/i }));
    expect(await screen.findByText(/switch active profile/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /caller executive/i }));
    await waitFor(() => {
      expect(authService.switchProfile).toHaveBeenCalledWith({ roleId: "r2" });
    });
  });
});
