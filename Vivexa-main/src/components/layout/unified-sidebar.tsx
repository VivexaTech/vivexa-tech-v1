"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Award,
  BadgePercent,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarOff,
  ChevronDown,
  ClipboardList,
  FileCheck,
  FileText,
  Film,
  FolderKanban,
  GalleryHorizontal,
  Globe,
  GraduationCap,
  History,
  Inbox,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Megaphone,
  MessageSquare,
  Newspaper,
  PenLine,
  Plus,
  ScrollText,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserPlus,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import { useAuth as useVivexaAuth } from "@/contexts/auth-context";
import { useAuth as useVitAuth } from "@/context/vit/AuthContext";
import { getNavForRole } from "@/lib/vit/rbac";
import { subscribePendingApprovals as subscribeVitApprovals } from "@/lib/vit/approvalService";
import { getPendingApprovalsCount as getVivexaPendingApprovals } from "@/lib/firebase/approvals";
import { resolveAdminScope } from "@/lib/sites";
import { WebsiteSwitcher } from "@/components/layout/website-switcher";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { AppModule } from "@/types/auth";

const VIT_ICONS: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  Courses: BookOpen,
  Categories: Layers,
  Students: Users,
  Admissions: UserPlus,
  Batches: Layers,
  "Live Classes": Video,
  Tests: ClipboardList,
  Attendance: CalendarCheck,
  Assignments: PenLine,
  Recordings: Film,
  "Study Materials": FileText,
  "Leave Requests": CalendarOff,
  Certificates: Award,
  "Inquiry Management": MessageSquare,
  "Holidays / Off Days": CalendarOff,
  Settings: Settings,
  Discounts: BadgePercent,
  "Offers & Notices": Megaphone,
  "Website Banners": GalleryHorizontal,
  "Fee Management": Award,
  "User Management": Users,
  Approvals: ShieldCheck,
  "Audit Logs": ScrollText,
  Analytics: ClipboardList,
  "Verify Tool": Award,
};

interface VivexaNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  match?: string;
  module: AppModule;
  writeRequired?: boolean;
  showBadge?: boolean;
}

const VIVEXA_NAV_GROUPS: { label: string; items: VivexaNavItem[] }[] = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, module: "dashboard" },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/users", label: "Users & Access", icon: Users, match: "/users", module: "users" },
      { href: "/departments", label: "Departments", icon: Building2, match: "/departments", module: "departments" },
      { href: "/approvals", label: "Approvals", icon: FileCheck, match: "/approvals", module: "approvals", showBadge: true },
      { href: "/audit-logs", label: "Audit Trail", icon: History, match: "/audit-logs", module: "audit_logs" },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/employees", label: "Employees", icon: Users, match: "/employees", module: "employees" },
      { href: "/employees/new", label: "Add Employee", icon: Plus, module: "employees", writeRequired: true },
      { href: "/employees/internship-letters", label: "Internship Letters", icon: Award, match: "/employees/internship-letters", module: "employees" },
      { href: "/employees/internship-letters/template", label: "Letter Template", icon: PenLine, module: "employees", writeRequired: true },
    ],
  },
  {
    label: "Website & Content",
    items: [
      { href: "/countries", label: "Countries", icon: Globe, match: "/countries", module: "countries" },
      { href: "/logos", label: "Client Logos", icon: Building2, match: "/logos", module: "logos" },
      { href: "/projects", label: "Projects", icon: FolderKanban, match: "/projects", module: "projects" },
      { href: "/services", label: "Services", icon: Briefcase, match: "/services", module: "services" },
    ],
  },
  {
    label: "Career Management",
    items: [
      { href: "/careers", label: "Opportunities", icon: Briefcase, match: "/careers", module: "careers" },
      { href: "/applications", label: "Applications", icon: Inbox, match: "/applications", module: "careers" },
    ],
  },
  {
    label: "Blog Management",
    items: [
      { href: "/blogs", label: "Articles", icon: Newspaper, match: "/blogs", module: "blogs" },
      { href: "/blogs/new", label: "Write Article", icon: Plus, module: "blogs", writeRequired: true },
    ],
  },
];

function isVivexaItemActive(pathname: string, href: string, match?: string) {
  if (href === "/dashboard") return pathname === href;
  if (
    href === "/employees/new" ||
    href === "/employees/internship-letters/template" ||
    href === "/blogs/new" ||
    href === "/users/new" ||
    href === "/departments/new"
  ) {
    return pathname === href;
  }
  if (href === "/employees") {
    return (
      pathname === "/employees" ||
      (pathname.startsWith("/employees/") &&
        pathname !== "/employees/new" &&
        !pathname.startsWith("/employees/internship-letters"))
    );
  }
  if (href === "/employees/internship-letters") {
    return pathname === "/employees/internship-letters";
  }
  if (match) {
    return pathname === match || pathname.startsWith(`${match}/`);
  }
  return pathname === href;
}

export function UnifiedSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const scope = resolveAdminScope(pathname);

  const { user: vitUser, logout: vitLogout } = useVitAuth();
  const {
    user: vivexaUser,
    adminUser: vivexaAdmin,
    unifiedSession,
    isSuperAdmin: vivexaSuperAdmin,
    isPrimarySuperAdmin,
    isGlobalSuperAdmin,
    hasVivexaAccess,
    hasVitAccess,
    can: vivexaCan,
    logout: vivexaLogout,
  } = useVivexaAuth();

  const anySignedIn = Boolean(vivexaUser || vitUser);
  const vitAllowed =
    !anySignedIn ||
    isPrimarySuperAdmin ||
    isGlobalSuperAdmin ||
    (unifiedSession ? hasVitAccess : Boolean(vitUser));
  const vivexaAllowed =
    !anySignedIn ||
    isPrimarySuperAdmin ||
    isGlobalSuperAdmin ||
    (unifiedSession ? hasVivexaAccess : Boolean(vivexaUser));
  const canManageUnifiedUsers = Boolean(isPrimarySuperAdmin || isGlobalSuperAdmin);

  const [vitOpenOverride, setVitOpenOverride] = useState<boolean | null>(null);
  const [vitMoreOpen, setVitMoreOpen] = useState(false);
  const [vivexaOpenOverride, setVivexaOpenOverride] = useState<boolean | null>(
    null,
  );
  const [vitPendingCount, setVitPendingCount] = useState(0);
  const [vivexaPendingCount, setVivexaPendingCount] = useState(0);

  const vitExpanded =
    vitOpenOverride ?? (scope === "vit" || scope === "overview");
  const vivexaExpanded =
    vivexaOpenOverride ?? (scope === "vivexa" || scope === "overview");

  useEffect(() => {
    if (vitUser?.role !== "Super Admin") {
      return;
    }
    return subscribeVitApprovals((reqs) => setVitPendingCount(reqs.length));
  }, [vitUser?.role]);

  useEffect(() => {
    if (!vivexaUser) {
      return;
    }
    let mounted = true;
    const loadCount = async () => {
      try {
        const count = await getVivexaPendingApprovals();
        if (mounted) setVivexaPendingCount(count);
      } catch {
        // ignore if offline or missing permission
      }
    };
    void loadCount();
    const interval = setInterval(() => void loadCount(), 30000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [vivexaUser]);

  const activeVitPendingCount =
    vitUser?.role === "Super Admin" ? vitPendingCount : 0;
  const activeVivexaPendingCount = vivexaUser && vivexaAllowed ? vivexaPendingCount : 0;

  const vitNav = getNavForRole(
    vitUser?.role,
    vitUser?.vitPermissions,
    vitUser?.email,
  );
  const vivexaGroups = VIVEXA_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (!vivexaCan(item.module, "view")) return false;
      if (item.writeRequired && !vivexaCan(item.module, "write")) return false;
      return true;
    }),
  })).filter((group) => group.items.length > 0);

  const handleVitLogout = async () => {
    await vitLogout();
    toast.success("Signed out of Website 1 (VIT)");
    onNavigate?.();
    if (scope === "vit") router.replace("/secure-admin/login");
  };

  const handleVivexaLogout = async () => {
    await vivexaLogout();
    toast.success("Signed out of Website 2 (Vivexa Tech)");
    onNavigate?.();
    if (scope === "vivexa") router.replace("/login");
  };

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="space-y-3 border-b border-border px-4 pb-4 pt-5">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 px-1"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white shadow-sm">
            V
          </div>
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold leading-tight tracking-tight text-foreground">
              Vivexa Admin
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              Centralized Control Panel
            </p>
          </div>
        </Link>

        <WebsiteSwitcher onNavigate={onNavigate} />
      </div>

      <nav className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {/* Root Overview */}
        <Link
          href="/"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all",
            pathname === "/"
              ? "bg-slate-900 text-white shadow-soft"
              : "text-secondary-foreground hover:bg-muted",
          )}
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          <span>Dashboard Overview</span>
        </Link>

        {/* Website 1: Vivexa Institute of Technology */}
        {vitAllowed ? (
        <div className="rounded-2xl border border-border/80 bg-muted/25 p-2">
          <button
            type="button"
            onClick={() => setVitOpenOverride(!vitExpanded)}
            className="flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-muted"
          >
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#EDE7FF] text-[#6C3CE9]">
                <GraduationCap className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  Website 1 · VIT
                </p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {vitUser ? vitUser.role || "Active" : "Sign in required"}
                </p>
              </div>
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                vitExpanded && "rotate-180",
              )}
            />
          </button>

          {vitExpanded ? (
            <div className="mt-2 space-y-1 border-t border-border/70 pt-2">
              {vitUser ? (
                <>
                  {vitNav.primary.map((item) => {
                    const active =
                      item.path === "/secure-admin"
                        ? pathname === item.path
                        : pathname === item.path ||
                          pathname.startsWith(`${item.path}/`);
                    const Icon = VIT_ICONS[item.name] || LayoutDashboard;

                    return (
                      <Link
                        key={item.path}
                        href={item.path}
                        onClick={onNavigate}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-all",
                          active
                            ? "bg-[#6C3CE9] text-white shadow-sm"
                            : "text-secondary-foreground hover:bg-card",
                        )}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{item.name}</span>
                      </Link>
                    );
                  })}

                  {vitNav.more.length > 0 ? (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setVitMoreOpen((v) => !v)}
                        className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-card hover:text-foreground"
                      >
                        <span>More VIT Tools</span>
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 transition-transform",
                            vitMoreOpen && "rotate-180",
                          )}
                        />
                      </button>
                      {vitMoreOpen ? (
                        <div className="mt-1 space-y-1 border-l border-border pl-2 ml-2">
                          {vitNav.more.map((item) => {
                            const active =
                              pathname === item.path ||
                              pathname.startsWith(`${item.path}/`);
                            const Icon = VIT_ICONS[item.name] || LayoutDashboard;

                            return (
                              <Link
                                key={item.path}
                                href={item.path}
                                onClick={onNavigate}
                                className={cn(
                                  "flex items-center justify-between rounded-lg px-2 py-1.5 text-xs transition-all",
                                  active
                                    ? "bg-[#EDE7FF] font-medium text-[#6C3CE9]"
                                    : "text-muted-foreground hover:bg-card hover:text-foreground",
                                )}
                              >
                                <span className="flex items-center gap-2 truncate">
                                  <Icon className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate">{item.name}</span>
                                </span>
                                {item.name === "Approvals" && activeVitPendingCount > 0 ? (
                                  <span className="ml-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                                    {activeVitPendingCount}
                                  </span>
                                ) : null}
                              </Link>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </>
              ) : (
                <Link
                  href="/secure-admin/login"
                  onClick={onNavigate}
                  className="flex items-center gap-2 rounded-xl bg-[#EDE7FF]/70 px-2.5 py-2 text-xs font-medium text-[#6C3CE9] hover:bg-[#EDE7FF]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign in to Website 1</span>
                </Link>
              )}
            </div>
          ) : null}
        </div>
        ) : null}

        {/* Website 2: Vivexa Tech */}
        {vivexaAllowed ? (
        <div className="rounded-2xl border border-border/80 bg-muted/25 p-2">
          <button
            type="button"
            onClick={() => setVivexaOpenOverride(!vivexaExpanded)}
            className="flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-muted"
          >
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-teal-700">
                <Globe className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  Website 2 · Vivexa Tech
                </p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {vivexaUser
                    ? vivexaSuperAdmin
                      ? "Super Admin"
                      : "Active"
                    : "Sign in required"}
                </p>
              </div>
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                vivexaExpanded && "rotate-180",
              )}
            />
          </button>

          {vivexaExpanded ? (
            <div className="mt-2 space-y-3 border-t border-border/70 pt-2">
              {vivexaUser ? (
                vivexaGroups.map((group) => (
                  <div key={group.label}>
                    <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {group.label}
                    </p>
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const active = isVivexaItemActive(
                          pathname,
                          item.href,
                          item.match,
                        );
                        const Icon = item.icon;
                        const showBadge =
                          item.showBadge && activeVivexaPendingCount > 0;

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavigate}
                            className={cn(
                              "flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-all",
                              active
                                ? "bg-teal-700 text-white shadow-sm"
                                : "text-secondary-foreground hover:bg-card",
                            )}
                          >
                            <span className="flex items-center gap-2.5 truncate">
                              <Icon className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {showBadge ? (
                              <span
                                className={cn(
                                  "flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-semibold",
                                  active
                                    ? "bg-white text-teal-700"
                                    : "bg-teal-700 text-white",
                                )}
                              >
                                {activeVivexaPendingCount}
                              </span>
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <Link
                  href="/login"
                  onClick={onNavigate}
                  className="flex items-center gap-2 rounded-xl bg-emerald-50 px-2.5 py-2 text-xs font-medium text-teal-700 hover:bg-emerald-100/70"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign in to Website 2</span>
                </Link>
              )}
            </div>
          ) : null}
        </div>
        ) : null}

        {/* Unified Multi-Org User Management (Global/Primary Super Admin only) */}
        {canManageUnifiedUsers ? (
          <Link
            href="/global-settings/users"
            onClick={onNavigate}
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all",
              pathname.startsWith("/global-settings/users")
                ? "bg-slate-900 text-white shadow-soft"
                : "text-secondary-foreground hover:bg-muted",
            )}
          >
            <span className="flex items-center gap-3 truncate">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span className="truncate">Unified Users</span>
            </span>
            <Badge variant="outline" className="text-[10px]">
              Both Orgs
            </Badge>
          </Link>
        ) : null}

        {/* Global Settings */}
        <Link
          href="/global-settings"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all",
            scope === "global-settings" && !pathname.startsWith("/global-settings/users")
              ? "bg-slate-900 text-white shadow-soft"
              : "text-secondary-foreground hover:bg-muted",
          )}
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" />
          <span>Global Settings</span>
        </Link>
      </nav>

      {/* Active Sessions Footer */}
      <div className="space-y-2 border-t border-border p-3">
        {scope === "vit" && vitUser ? (
          <div className="space-y-2 rounded-xl bg-muted/60 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-semibold text-foreground">
                {vitUser.fullName || "VIT Admin"}
              </p>
              <Badge variant="outline" className="text-[10px]">
                {vitUser.role}
              </Badge>
            </div>
            <p className="truncate text-[11px] text-muted-foreground">
              {vitUser.email}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-full justify-start text-xs"
              onClick={handleVitLogout}
            >
              <LogOut className="mr-2 h-3.5 w-3.5" />
              Sign out Website 1
            </Button>
          </div>
        ) : null}

        {scope === "vivexa" && vivexaUser ? (
          <div className="space-y-2 rounded-xl bg-muted/60 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-semibold text-foreground">
                {vivexaAdmin?.displayName || vivexaUser.displayName || "Admin"}
              </p>
              {vivexaSuperAdmin ? (
                <Badge variant="outline" className="text-[10px]">
                  Super Admin
                </Badge>
              ) : null}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">
              {vivexaAdmin?.email || vivexaUser.email}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-full justify-start text-xs"
              onClick={handleVivexaLogout}
            >
              <LogOut className="mr-2 h-3.5 w-3.5" />
              Sign out Website 2
            </Button>
          </div>
        ) : null}

        {(scope === "overview" || scope === "global-settings") && (
          <div className="space-y-1.5 rounded-xl bg-muted/60 p-2.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Website 1 (VIT)</span>
              {vitUser ? (
                <button
                  type="button"
                  onClick={handleVitLogout}
                  className="font-medium text-emerald-700 hover:underline"
                >
                  Connected · Sign out
                </button>
              ) : (
                <Link
                  href="/secure-admin/login"
                  onClick={onNavigate}
                  className="font-medium text-[#6C3CE9] hover:underline"
                >
                  Sign in
                </Link>
              )}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Website 2 (Tech)</span>
              {vivexaUser ? (
                <button
                  type="button"
                  onClick={handleVivexaLogout}
                  className="font-medium text-emerald-700 hover:underline"
                >
                  Connected · Sign out
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={onNavigate}
                  className="font-medium text-teal-700 hover:underline"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
