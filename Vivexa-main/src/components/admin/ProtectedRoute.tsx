"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { ShieldAlert, Globe } from "lucide-react";
import { useAuth } from "@/context/vit/AuthContext";
import { useAuth as useVivexaAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";

const CHANGE_PASSWORD_PATH = "/secure-admin/change-password";
const LOGIN_PATH = "/secure-admin/login";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const {
    user: vivexaUser,
    hasVivexaAccess,
    hasVitAccess,
    loading: vivexaLoading,
    logout: unifiedLogout,
  } = useVivexaAuth();
  const router = useRouter();
  const pathname = usePathname();

  const blockedFromVit = Boolean(!loading && !vivexaLoading && !user && vivexaUser && !hasVitAccess);

  useEffect(() => {
    if (loading || vivexaLoading) return;
    if (blockedFromVit) return;

    if (!user && pathname !== LOGIN_PATH) {
      router.push(LOGIN_PATH);
      return;
    }

    if (user && pathname === LOGIN_PATH) {
      if (user.mustChangePassword) {
        router.push(CHANGE_PASSWORD_PATH);
      } else {
        router.push("/secure-admin");
      }
      return;
    }

    if (
      user?.mustChangePassword &&
      pathname !== CHANGE_PASSWORD_PATH &&
      pathname !== LOGIN_PATH
    ) {
      router.push(CHANGE_PASSWORD_PATH);
    }
  }, [user, loading, vivexaLoading, blockedFromVit, router, pathname]);

  if (loading || (vivexaLoading && !user)) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#6C3CE9] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (blockedFromVit && pathname !== LOGIN_PATH) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-destructive/20 bg-card p-8 text-center shadow-lift">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Organization Access Restricted
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Your account does not have access to{" "}
            <span className="font-semibold text-foreground">
              Vivexa Institute of Technology (VIT)
            </span>
            . Contact the primary Super Admin if you need multi-organization access.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            {hasVivexaAccess ? (
              <Button asChild className="w-full">
                <Link href="/dashboard">
                  <Globe className="mr-2 h-4 w-4" />
                  Return to Vivexa Tech
                </Link>
              </Button>
            ) : null}
            <Button
              variant="outline"
              className="w-full"
              onClick={async () => {
                await unifiedLogout();
                router.replace(LOGIN_PATH);
              }}
            >
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!user && pathname !== LOGIN_PATH) {
    return null;
  }

  if (user?.mustChangePassword && pathname !== CHANGE_PASSWORD_PATH && pathname !== LOGIN_PATH) {
    return null;
  }

  return <>{children}</>;
}
