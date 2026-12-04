"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, UserCog } from "lucide-react";
import { UnifiedShell } from "@/components/layout/unified-shell";
import { UnifiedUserForm } from "@/components/unified/unified-user-form";
import { useAuth } from "@/contexts/auth-context";
import { getDepartments } from "@/lib/firebase/departments";
import { getAnyFirebaseIdToken } from "@/lib/unified-session-client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Department } from "@/types/department";
import type { UnifiedUser, UnifiedUserUpsertInput } from "@/types/unified-auth";

export default function EditUnifiedUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const emailParam = decodeURIComponent(id);
  const { isPrimarySuperAdmin, isGlobalSuperAdmin, loading: authLoading } = useAuth();
  const [user, setUser] = useState<UnifiedUser | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    (async () => {
      if (!isPrimarySuperAdmin && !isGlobalSuperAdmin) {
        if (active) setLoading(false);
        return;
      }
      try {
        const token = await getAnyFirebaseIdToken();
        const [depts, userRes] = await Promise.all([
          getDepartments().catch(() => []),
          token
            ? fetch(`/api/unified/users/${encodeURIComponent(emailParam)}`, {
                headers: { Authorization: `Bearer ${token}` },
              })
            : Promise.resolve(null),
        ]);
        if (active) {
          setDepartments(depts);
          if (userRes && userRes.ok) {
            const data = await userRes.json();
            setUser(data.user || null);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [authLoading, emailParam, isPrimarySuperAdmin, isGlobalSuperAdmin]);

  const handleSubmit = async (input: UnifiedUserUpsertInput) => {
    const token = await getAnyFirebaseIdToken();
    if (!token) throw new Error("Authentication required.");
    const res = await fetch(
      `/api/unified/users/${encodeURIComponent(emailParam)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(input),
      },
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Failed to update unified user.");
    }
    return data;
  };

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
              <UserCog className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">
                Edit Unified User Access
              </h1>
              <p className="text-sm text-muted-foreground">{emailParam}</p>
            </div>
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : !user ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            User record not found.
          </div>
        ) : (
          <UnifiedUserForm
            mode="edit"
            initialData={user}
            departments={departments}
            onSubmit={handleSubmit}
          />
        )}
      </div>
    </UnifiedShell>
  );
}
