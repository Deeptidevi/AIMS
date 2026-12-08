import { useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  LogOut,
  Menu,
  RefreshCw,
  X,
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { ChangePasswordModal } from "../components/ChangePasswordModal";
import { ProfileSwitchModal } from "../components/ProfileSwitchModal";
import { HR_NAV_GROUPS, HR_NAV_ITEMS, WORKSPACE_NAV_ITEMS } from "../config/navigation";
import { useAuth } from "../contexts/AuthContext";

export function AppLayout() {
  const { session, logout, hasPermission } = useAuth();
  const location = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const mustChangePassword = Boolean(session?.user.mustChangePassword);

  const visibleHrGroups = useMemo(() => {
    return HR_NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          !item.requiredPermission ||
          hasPermission(item.requiredPermission.resource, item.requiredPermission.action),
      ),
    })).filter((group) => group.items.length > 0);
  }, [hasPermission]);

  const [expandedHrGroups, setExpandedHrGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const group of HR_NAV_GROUPS) {
      if (group.items.some((item) => location.pathname.startsWith(item.path))) {
        initial[group.id] = true;
      }
    }
    if (Object.keys(initial).length === 0) {
      initial["hr-administration"] = true;
    }
    return initial;
  });

  const toggleHrGroup = (groupId: string) => {
    setExpandedHrGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const hasSalesWorkspaceAccess = useMemo(() => {
    if (!session) return false;
    return session.permissions.some(
      (p) => p.resource === "*" || !p.resource.startsWith("hr:"),
    );
  }, [session]);

  const activeNav = useMemo(() => {
    const allItems = [...WORKSPACE_NAV_ITEMS, ...HR_NAV_ITEMS];
    return (
      allItems.find((item) =>
        item.path === "/"
          ? location.pathname === "/"
          : location.pathname.startsWith(item.path),
      ) ?? WORKSPACE_NAV_ITEMS[0]
    );
  }, [location.pathname]);

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date());
  }, []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const sidebarContent = (mobile: boolean) => {
    const compact = !mobile && isCollapsed;

    return (
      <div className="flex h-full flex-col bg-aim-navy text-slate-100">
        {/* Branding */}
        <div className="flex items-center justify-between border-b border-aim-navy-border px-4 py-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-aim-teal font-bold tracking-tight text-white shadow-sm">
              AIM
            </div>
            {!compact && (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-white">
                  Sales Journey
                </p>
                <p className="truncate text-[11px] font-medium text-slate-400">
                  Fundsroom Operations
                </p>
              </div>
            )}
          </div>

          {mobile ? (
            <button
              type="button"
              onClick={() => setIsMobileOpen(false)}
              className="rounded-md p-1.5 text-slate-400 hover:bg-aim-navy-light hover:text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              className="hidden rounded-md p-1 text-slate-400 hover:bg-aim-navy-light hover:text-white lg:inline-flex"
              aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
              title={compact ? "Expand sidebar" : "Collapse sidebar"}
            >
              {compact ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Active Profile Card */}
        {session && (
          <div className="border-b border-aim-navy-border px-3 py-3">
            {compact ? (
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(true)}
                className="flex w-full items-center justify-center rounded-lg bg-aim-navy-light p-2 text-xs font-semibold text-teal-300 hover:bg-slate-800"
                title={`${session.user.fullName} — ${session.activeRole.name}`}
              >
                {session.user.fullName
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </button>
            ) : (
              <div className="rounded-lg border border-aim-navy-border bg-aim-navy-light/90 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-teal-300">
                      Active Profile
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-white">
                      {session.user.fullName}
                    </p>
                    <p className="truncate text-xs text-slate-300">
                      {session.user.designation}
                    </p>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 border-t border-aim-navy-border/80 pt-2">
                  <span className="truncate rounded bg-aim-navy px-2 py-0.5 text-[11px] font-medium text-teal-200">
                    {session.activeRole.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsProfileModalOpen(true)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-aim-teal/20 px-2 py-1 text-[11px] font-medium text-teal-200 transition hover:bg-aim-teal hover:text-white"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Switch Profile
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Scrollable Workspace & HR Navigation */}
        <div className="sidebar-scroll flex-1 overflow-y-auto px-2.5 py-3">
          {hasSalesWorkspaceAccess && (
            <nav aria-label="Workspace navigation" className="space-y-1">
              {!compact && (
                <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Workspace
                </p>
              )}
              {WORKSPACE_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.path === "/"}
                    onClick={() => setIsMobileOpen(false)}
                    title={compact ? item.label : undefined}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                        isActive
                          ? "bg-aim-teal text-white shadow-sm"
                          : "text-slate-300 hover:bg-aim-navy-light hover:text-white"
                      } ${compact ? "justify-center px-2" : ""}`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!compact && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </nav>
          )}

          {visibleHrGroups.length > 0 && (
            <nav
              aria-label="HR Management navigation"
              data-testid="hr-management-nav-section"
              className={hasSalesWorkspaceAccess ? "mt-4 border-t border-aim-navy-border/80 pt-3" : ""}
            >
              {!compact && (
                <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-teal-300/90">
                  HR Management
                </p>
              )}
              <div className="space-y-1">
                {visibleHrGroups.map((group) => {
                  const GroupIcon = group.icon;
                  const isGroupActive = group.items.some((item) =>
                    location.pathname.startsWith(item.path),
                  );
                  const isExpanded = expandedHrGroups[group.id] ?? isGroupActive;

                  if (compact) {
                    const firstItem = group.items[0];
                    if (!firstItem) return null;
                    return (
                      <NavLink
                        key={group.id}
                        to={firstItem.path}
                        onClick={() => setIsMobileOpen(false)}
                        title={group.label}
                        className={`group flex items-center justify-center rounded-lg px-2 py-2 text-[13px] font-medium transition-colors ${
                          isGroupActive
                            ? "bg-aim-teal text-white shadow-sm"
                            : "text-slate-300 hover:bg-aim-navy-light hover:text-white"
                        }`}
                      >
                        <GroupIcon className="h-4 w-4 shrink-0" />
                      </NavLink>
                    );
                  }

                  return (
                    <div key={group.id} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => toggleHrGroup(group.id)}
                        aria-expanded={isExpanded}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[12px] font-semibold transition-colors ${
                          isGroupActive
                            ? "bg-aim-navy-light text-teal-200"
                            : "text-slate-300 hover:bg-aim-navy-light/70 hover:text-white"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <GroupIcon className="h-4 w-4 shrink-0 text-teal-300/90" />
                          <span className="truncate">{group.label}</span>
                        </span>
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="ml-3 space-y-0.5 border-l border-aim-navy-border/80 pl-2.5">
                          {group.items.map((item) => {
                            const ItemIcon = item.icon;
                            return (
                              <NavLink
                                key={item.id}
                                to={item.path}
                                onClick={() => setIsMobileOpen(false)}
                                className={({ isActive }) =>
                                  `group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                                    isActive
                                      ? "bg-aim-teal text-white shadow-sm"
                                      : "text-slate-300 hover:bg-aim-navy-light hover:text-white"
                                  }`
                                }
                              >
                                <ItemIcon className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{item.label}</span>
                              </NavLink>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </nav>
          )}
        </div>

        {/* Footer / Change Password & Sign Out */}
        <div className="space-y-1 border-t border-aim-navy-border p-3">
          <button
            type="button"
            onClick={() => setIsPasswordModalOpen(true)}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-aim-navy-light hover:text-white ${
              compact ? "justify-center px-2" : ""
            }`}
            title="Change password"
          >
            <KeyRound className="h-4 w-4 shrink-0" />
            {!compact && <span>Change Password</span>}
          </button>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={() => void handleLogout()}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-aim-navy-light hover:text-white disabled:opacity-50 ${
              compact ? "justify-center px-2" : ""
            }`}
            title="Sign out"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!compact && <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen overflow-hidden bg-aim-surface">
      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          isCollapsed ? "w-[72px]" : "w-64"
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setIsMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 shrink-0">{sidebarContent(true)}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Application Header */}
        <header className="shrink-0 border-b border-aim-border bg-white px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileOpen(true)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div>
                <h1 className="text-lg font-semibold leading-tight text-slate-900">
                  {activeNav?.label}
                </h1>
                <p className="text-xs text-slate-500">{activeNav?.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {activeNav?.actionRequiredLabel && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                  Action Required
                </span>
              )}

              <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                <span>{formattedDate}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      <ProfileSwitchModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />

      <ChangePasswordModal
        isOpen={mustChangePassword || isPasswordModalOpen}
        required={mustChangePassword}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </div>
  );
}
