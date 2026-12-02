import { AuthGuard } from "@/components/auth/auth-guard";
import { UnifiedShell } from "@/components/layout/unified-shell";

export const dynamic = "force-dynamic";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <UnifiedShell>
        <div className="mx-auto max-w-7xl">{children}</div>
      </UnifiedShell>
    </AuthGuard>
  );
}
