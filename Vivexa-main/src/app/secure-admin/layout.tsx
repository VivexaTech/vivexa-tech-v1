"use client";

import { usePathname } from "next/navigation";
import ProtectedRoute from "@/components/admin/ProtectedRoute";
import RoleGuard from "@/components/admin/RoleGuard";
import { UnifiedShell } from "@/components/layout/unified-shell";
import { useAuth as useVivexaAuth } from "@/contexts/auth-context";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/secure-admin/login";
  const { user: vivexaUser } = useVivexaAuth();

  if (isLoginPage) {
    if (vivexaUser) {
      return (
        <ProtectedRoute>
          <UnifiedShell>{children}</UnifiedShell>
        </ProtectedRoute>
      );
    }

    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-[#F4F6FA] text-slate-900 font-sans">
          {children}
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <UnifiedShell contentClassName="bg-[#F4F6FA] text-slate-900">
        <RoleGuard>
          <div className="admin-page">{children}</div>
        </RoleGuard>
      </UnifiedShell>
    </ProtectedRoute>
  );
}
