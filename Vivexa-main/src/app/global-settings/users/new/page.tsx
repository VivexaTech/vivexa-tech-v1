"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, UserPlus } from "lucide-react";
import { UnifiedShell } from "@/components/layout/unified-shell";
import { UnifiedUserForm } from "@/components/unified/unified-user-form";
import { useAuth } from "@/contexts/auth-context";
import { getDepartments } from "@/lib/firebase/departments";
import { getAnyFirebaseIdToken } from "@/lib/unified-session-client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Department } from "@/types/department";
import type { UnifiedUserUpsertInput } from "@/types/unified-auth";

export default function NewUnifiedUserPage() {
  const { isPrimarySuperAdmin, isGlobalSuperAdmin, loading: authLoading } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDepartments()
      .then(setDepartments)
      .catch(() => setDepartments([]))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (input: UnifiedUserUpsertInput) => {
    const token = await getAnyFirebaseIdToken();
    if (!token) throw new Error("Authentication required.");
    const res = await fetch("/api/unified/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Failed to create unified user.");
    }
    return data;
  };

  if (!authLoading && !isPrimarySuperAdmin && !isGlobalSuperAdmin) {
    return (
      <UnifiedShell>
        <div className="py-12 text-center text-sm text-muted-foreground">
          Global Super Admin access is required to create unified users.
        </div>
      </UnifiedShell>
    );
  }

  return (
    <UnifiedShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/global-settings/users">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
                Add Unified Administrator
              </h1>
              <p className="text-sm text-muted-foreground">
                Provision one user identity and grant access to Vivexa Tech, VIT, or both.
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : (
          <UnifiedUserForm
            mode="create"
            departments={departments}
            onSubmit={handleSubmit}
          />
        )}
      </div>
    </UnifiedShell>
  );
}
