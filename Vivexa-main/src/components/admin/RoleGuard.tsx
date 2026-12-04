"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/vit/AuthContext";
import { canAccessPath } from "@/lib/vit/rbac";

export default function RoleGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const allowed =
    !user ||
    pathname.includes("/login") ||
    canAccessPath(user.role, pathname, user.vitPermissions, user.email);

  useEffect(() => {
    if (loading || !user) return;
    if (!allowed) {
      router.replace("/secure-admin");
    }
  }, [user, loading, allowed, router]);

  if (!loading && user && !allowed) {
    return null;
  }

  return <>{children}</>;
}
