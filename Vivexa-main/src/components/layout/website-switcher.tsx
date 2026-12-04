"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { GraduationCap, Globe, LayoutGrid } from "lucide-react";
import { toast } from "sonner";
import { useAuth as useVivexaAuth } from "@/contexts/auth-context";
import { useAuth as useVitAuth } from "@/context/vit/AuthContext";
import { resolveAdminScope, WEBSITES, type AdminScope } from "@/lib/sites";
import { cn } from "@/lib/utils";

type WebsiteSwitcherProps = {
  compact?: boolean;
  onNavigate?: () => void;
};

export function WebsiteSwitcher({
  compact = false,
  onNavigate,
}: WebsiteSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();
  const scope = resolveAdminScope(pathname);
  const { user: vitUser, loading: vitLoading } = useVitAuth();
  const {
    user: vivexaUser,
    unifiedSession,
    hasVivexaAccess,
    hasVitAccess,
    isPrimarySuperAdmin,
    isGlobalSuperAdmin,
    loading: vivexaLoading,
  } = useVivexaAuth();

  const anySignedIn = Boolean(vivexaUser || vitUser);
  const showVitOption =
    !anySignedIn ||
    isPrimarySuperAdmin ||
    isGlobalSuperAdmin ||
    (unifiedSession ? hasVitAccess : Boolean(vitUser));
  const showVivexaOption =
    !anySignedIn ||
    isPrimarySuperAdmin ||
    isGlobalSuperAdmin ||
    (unifiedSession ? hasVivexaAccess : Boolean(vivexaUser));

  const switchTo = (target: AdminScope) => {
    if (target === "vit" && !showVitOption) {
      toast.error("Your account does not have access to Website 1 (VIT).");
      return;
    }
    if (target === "vivexa" && !showVivexaOption) {
      toast.error("Your account does not have access to Website 2 (Vivexa Tech).");
      return;
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem("vivexa_unified_last_scope", target);
    }
    onNavigate?.();
    if (target === "overview") {
      router.push("/");
    } else if (target === "vit") {
      router.push(vitUser || hasVitAccess ? WEBSITES.vit.dashboardPath : WEBSITES.vit.loginPath);
    } else if (target === "vivexa") {
      router.push(
        vivexaUser || hasVivexaAccess
          ? WEBSITES.vivexa.dashboardPath
          : WEBSITES.vivexa.loginPath,
      );
    } else {
      router.push("/global-settings");
    }
  };

  if (compact) {
    return (
      <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/60 p-1">
        <button
          type="button"
          onClick={() => switchTo("overview")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all",
            scope === "overview"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Overview</span>
        </button>

        {showVitOption ? (
          <button
            type="button"
            onClick={() => switchTo("vit")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all",
              scope === "vit"
                ? "bg-[#6C3CE9] text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                vitLoading
                  ? "bg-slate-300"
                  : vitUser || hasVitAccess
                    ? scope === "vit"
                      ? "bg-emerald-300"
                      : "bg-emerald-500"
                    : scope === "vit"
                      ? "bg-amber-200"
                      : "bg-amber-500",
              )}
            />
            <GraduationCap className="h-3.5 w-3.5" />
            <span>VIT</span>
          </button>
        ) : null}

        {showVivexaOption ? (
          <button
            type="button"
            onClick={() => switchTo("vivexa")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all",
              scope === "vivexa"
                ? "bg-teal-700 text-white shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                vivexaLoading
                  ? "bg-slate-300"
                  : vivexaUser || hasVivexaAccess
                    ? scope === "vivexa"
                      ? "bg-emerald-300"
                      : "bg-emerald-500"
                    : scope === "vivexa"
                      ? "bg-amber-200"
                      : "bg-amber-500",
              )}
            />
            <Globe className="h-3.5 w-3.5" />
            <span>Vivexa Tech</span>
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-1.5 rounded-2xl border border-border bg-muted/50 p-1.5">
      <Link
        href="/"
        onClick={onNavigate}
        className={cn(
          "flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all",
          scope === "overview"
            ? "bg-card text-foreground shadow-sm"
            : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
        )}
      >
        <span className="flex items-center gap-2">
          <LayoutGrid className="h-3.5 w-3.5" />
          All Websites Overview
        </span>
      </Link>

      <div
        className={cn(
          "grid gap-1",
          showVitOption && showVivexaOption ? "grid-cols-2" : "grid-cols-1",
        )}
      >
        {showVitOption ? (
          <button
            type="button"
            onClick={() => switchTo("vit")}
            className={cn(
              "flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-all",
              scope === "vit"
                ? "bg-[#6C3CE9] text-white shadow-sm"
                : "bg-card/70 text-foreground hover:bg-card",
            )}
          >
            <span className="truncate">Website 1 · VIT</span>
            <span
              title={vitUser || hasVitAccess ? "Connected" : "Sign in required"}
              className={cn(
                "ml-1 h-2 w-2 shrink-0 rounded-full",
                vitLoading
                  ? "bg-slate-300"
                  : vitUser || hasVitAccess
                    ? scope === "vit"
                      ? "bg-emerald-300"
                      : "bg-emerald-500"
                    : scope === "vit"
                      ? "bg-amber-200"
                      : "bg-amber-500",
              )}
            />
          </button>
        ) : null}

        {showVivexaOption ? (
          <button
            type="button"
            onClick={() => switchTo("vivexa")}
            className={cn(
              "flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-all",
              scope === "vivexa"
                ? "bg-teal-700 text-white shadow-sm"
                : "bg-card/70 text-foreground hover:bg-card",
            )}
          >
            <span className="truncate">Website 2 · Tech</span>
            <span
              title={vivexaUser || hasVivexaAccess ? "Connected" : "Sign in required"}
              className={cn(
                "ml-1 h-2 w-2 shrink-0 rounded-full",
                vivexaLoading
                  ? "bg-slate-300"
                  : vivexaUser || hasVivexaAccess
                    ? scope === "vivexa"
                      ? "bg-emerald-300"
                      : "bg-emerald-500"
                    : scope === "vivexa"
                      ? "bg-amber-200"
                      : "bg-amber-500",
              )}
            />
          </button>
        ) : null}
      </div>
    </div>
  );
}
