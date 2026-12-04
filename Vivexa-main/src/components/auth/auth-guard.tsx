"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert, LogOut, GraduationCap } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useAuth as useVitAuth } from "@/context/vit/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const {
    user,
    adminUser,
    isDeactivated,
    hasVivexaAccess,
    hasVitAccess,
    loading,
    logout,
  } = useAuth();
  const { user: vitUser, loading: vitLoading } = useVitAuth();
  const router = useRouter();
  const pathname = usePathname();

  const hasAnySession = Boolean(user || vitUser);

  useEffect(() => {
    if (!loading && !vitLoading && !hasAnySession) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, vitLoading, hasAnySession, router, pathname]);

  if (loading || (vitLoading && !user)) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!hasAnySession) return null;

  if (isDeactivated || !hasVivexaAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md rounded-2xl border border-destructive/20 bg-card p-8 text-center shadow-lift">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
            {isDeactivated
              ? "Account Access Suspended"
              : "Vivexa Tech Access Restricted"}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {isDeactivated ? (
              <>
                Your account status is currently marked as{" "}
                <span className="font-semibold text-destructive uppercase">
                  {adminUser?.status || "inactive"}
                </span>
                . Access to administrative tools has been restricted by the Super Administrator.
              </>
            ) : (
              <>
                Your account is not assigned to{" "}
                <span className="font-semibold text-foreground">
                  Website 2 (Vivexa Tech)
                </span>
                .
              </>
            )}
          </p>
          <div className="mt-6 flex flex-col gap-2">
            {!isDeactivated && (hasVitAccess || vitUser) ? (
              <Button asChild className="w-full">
                <Link href="/secure-admin">
                  <GraduationCap className="mr-2 h-4 w-4" />
                  Open Website 1 (VIT)
                </Link>
              </Button>
            ) : null}
            <Button
              variant="outline"
              className="w-full"
              onClick={async () => {
                await logout();
                router.replace("/login");
              }}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
