"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Database, Menu, X } from "lucide-react";
import { UnifiedSidebar } from "@/components/layout/unified-sidebar";
import { WebsiteSwitcher } from "@/components/layout/website-switcher";
import { useAuth as useVivexaAuth } from "@/contexts/auth-context";
import { useAuth as useVitAuth } from "@/context/vit/AuthContext";
import { resolveAdminScope, WEBSITES } from "@/lib/sites";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function UnifiedShell({
  children,
  contentClassName,
}: {
  children: React.ReactNode;
  contentClassName?: string;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const scope = resolveAdminScope(pathname);
  const { user: vitUser } = useVitAuth();
  const { user: vivexaUser, adminUser: vivexaAdmin } = useVivexaAuth();

  const activeSite =
    scope === "vit"
      ? WEBSITES.vit
      : scope === "vivexa"
        ? WEBSITES.vivexa
        : null;

  const activeDisplayName =
    scope === "vit"
      ? vitUser?.fullName || vitUser?.email || "VIT Session"
      : scope === "vivexa"
        ? vivexaAdmin?.displayName ||
          vivexaUser?.displayName ||
          vivexaUser?.email ||
          "Vivexa Tech Session"
        : "Unified Admin";

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-border bg-card lg:block">
        <UnifiedSidebar />
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="no-print fixed inset-0 z-50 bg-slate-950/45 lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <motion.aside
            initial={{ x: -290 }}
            animate={{ x: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="h-full w-72 border-r border-border bg-card shadow-lift"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-end border-b border-border px-3 py-2 lg:hidden">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="h-[calc(100%-49px)]">
              <UnifiedSidebar onNavigate={() => setMobileOpen(false)} />
            </div>
          </motion.aside>
        </motion.div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-card/85 px-3 py-2.5 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                    activeSite
                      ? activeSite.badgeClass
                      : "border-border bg-muted text-foreground",
                  )}
                >
                  <Database className="h-3 w-3" />
                  {activeSite
                    ? activeSite.shortName
                    : scope === "global-settings"
                      ? "Global Settings"
                      : "All Websites Overview"}
                </span>
                {activeSite ? (
                  <span className="hidden text-xs text-muted-foreground md:inline">
                    {activeSite.domain} · {activeSite.firebaseLabel}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <WebsiteSwitcher compact />
            <div
              className={cn(
                "hidden h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white sm:flex",
                scope === "vit"
                  ? "brand-gradient"
                  : scope === "vivexa"
                    ? "bg-teal-700"
                    : "bg-slate-800",
              )}
              title={activeDisplayName}
            >
              {activeDisplayName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main
          className={cn(
            "min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8",
            contentClassName,
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
