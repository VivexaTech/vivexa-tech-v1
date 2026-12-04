"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Edit, Globe, GraduationCap, ShieldCheck } from "lucide-react";
import { UnifiedShell } from "@/components/layout/unified-shell";
import { useAuth } from "@/contexts/auth-context";
import { getAnyFirebaseIdToken } from "@/lib/unified-session-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { UnifiedUser } from "@/types/unified-auth";

export default function UnifiedUserDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const emailParam = decodeURIComponent(id);
  const { isPrimarySuperAdmin, isGlobalSuperAdmin, loading: authLoading } = useAuth();
  const [user, setUser] = useState<UnifiedUser | null>(null);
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
        if (!token) return;
        const res = await fetch(
          `/api/unified/users/${encodeURIComponent(emailParam)}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (res.ok && active) {
          const data = await res.json();
          setUser(data.user || null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [authLoading, emailParam, isPrimarySuperAdmin, isGlobalSuperAdmin]);

  return (
    <UnifiedShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/global-settings/users">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">
                {user?.displayName || emailParam}
              </h1>
              <p className="text-sm text-muted-foreground">{emailParam}</p>
            </div>
          </div>

          {user ? (
            <Button asChild>
              <Link
                href={`/global-settings/users/${encodeURIComponent(user.email)}/edit`}
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Access &amp; Roles
              </Link>
            </Button>
          ) : null}
        </div>

        {loading ? (
          <Skeleton className="h-72 w-full rounded-2xl" />
        ) : !user ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              User record not found in unified directory.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  Identity Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs text-muted-foreground">Account Status</p>
                  <Badge className="mt-1">{user.status}</Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Job Title</p>
                  <p className="mt-1 font-medium">{user.jobTitle || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Last Login</p>
                  <p className="mt-1 font-medium">
                    {user.lastLoginAt
                      ? new Date(user.lastLoginAt).toLocaleString("en-GB")
                      : "Never"}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Globe className="h-4 w-4 text-teal-700" />
                  Vivexa Tech Membership
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  <strong>Access:</strong>{" "}
                  {user.organizations.vivexa.enabled ? "Enabled" : "Not Assigned"}
                </p>
                <p>
                  <strong>Role:</strong>{" "}
                  {user.organizations.vivexa.isSuperAdmin
                    ? "Super Admin"
                    : user.organizations.vivexa.roleLabel || "Custom"}
                </p>
                <p>
                  <strong>Departments:</strong>{" "}
                  {user.organizations.vivexa.departments.length
                    ? user.organizations.vivexa.departments.join(", ")
                    : "None"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <GraduationCap className="h-4 w-4 text-[#6C3CE9]" />
                  VIT Membership
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  <strong>Access:</strong>{" "}
                  {user.organizations.vit.enabled ? "Enabled" : "Not Assigned"}
                </p>
                <p>
                  <strong>Role:</strong>{" "}
                  {user.organizations.vit.roleLabel || user.organizations.vit.role}
                </p>
                <p>
                  <strong>Staff ID:</strong>{" "}
                  {user.organizations.vit.staffId || "Not assigned"}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </UnifiedShell>
  );
}
