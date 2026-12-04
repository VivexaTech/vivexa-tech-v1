"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Cloud,
  Database,
  ExternalLink,
  Globe,
  GraduationCap,
  LogIn,
  LogOut,
  Server,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { UnifiedShell } from "@/components/layout/unified-shell";
import { useAuth as useVitAuth } from "@/context/vit/AuthContext";
import { useAuth as useVivexaAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";

type SystemStatus = {
  isolated: boolean;
  vit: {
    clientConfigured: boolean;
    clientProjectId: string | null;
    adminConfigured: boolean;
    adminProjectId: string | null;
    resendConfigured: boolean;
    cloudflareStreamConfigured: boolean;
    youtubeConfigured: boolean;
  };
  vivexa: {
    clientConfigured: boolean;
    clientProjectId: string | null;
    adminConfigured: boolean;
    adminProjectId: string | null;
  };
  cloudinary: {
    cloudName: string | null;
    hasUploadPreset: boolean;
    hasSignedCredentials: boolean;
    configured: boolean;
  };
};

export default function GlobalSettingsPage() {
  const { user: vitUser, logout: vitLogout } = useVitAuth();
  const {
    user: vivexaUser,
    adminUser: vivexaAdmin,
    isPrimarySuperAdmin,
    isGlobalSuperAdmin,
    logout: vivexaLogout,
  } = useVivexaAuth();
  const [status, setStatus] = useState<SystemStatus | null>(null);

  useEffect(() => {
    fetch("/api/system/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SystemStatus | null) => {
        if (data) setStatus(data);
      })
      .catch(() => undefined);
  }, []);

  return (
    <UnifiedShell>
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="flex items-center gap-2 font-display text-3xl font-semibold tracking-tight text-foreground">
            <SlidersHorizontal className="h-7 w-7 text-primary" />
            Global Settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Verify isolated Firebase connections, independent auth sessions,
            shared Cloudinary storage, and existing hosting endpoints.
          </p>
        </div>

        {isPrimarySuperAdmin || isGlobalSuperAdmin ? (
          <Card className="border-primary/25 bg-primary/[0.03]">
            <CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  <h2 className="font-semibold text-foreground">
                    Unified Super Admin &amp; Multi-Org User Directory
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground">
                  Manage single login identities, assign access across Vivexa Tech &amp; VIT independently, suspend accounts, or migrate existing users.
                </p>
              </div>
              <Button asChild size="sm">
                <Link href="/global-settings/users">
                  Open Unified User Management
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {status && !status.isolated ? (
          <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Firebase Project Isolation Warning
              </p>
              <p className="mt-0.5 text-xs">
                Website 1 and Website 2 appear to share the same Firebase
                project ID. Ensure{" "}
                <code>NEXT_PUBLIC_VIT_FIREBASE_PROJECT_ID</code> /{" "}
                <code>VIT_FIREBASE_PROJECT_ID</code> and{" "}
                <code>NEXT_PUBLIC_VIVEXA_FIREBASE_PROJECT_ID</code> /{" "}
                <code>FIREBASE_PROJECT_ID</code> point to their separate
                Firebase projects.
              </p>
            </div>
          </div>
        ) : null}

        <div className="grid gap-6 md:grid-cols-2">
          {/* Website 1 Settings Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDE7FF] text-[#6C3CE9]">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">
                      Website 1 · Vivexa Institute
                    </CardTitle>
                    <CardDescription>vit.vivexatech.in</CardDescription>
                  </div>
                </div>
                <Badge variant="outline">Named App: vit</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <StatusRow
                label="Client SDK (NEXT_PUBLIC_VIT_FIREBASE_*)"
                ok={Boolean(status?.vit.clientConfigured)}
                detail={status?.vit.clientProjectId || "Not set"}
              />
              <StatusRow
                label="Admin SDK (VIT_FIREBASE_*)"
                ok={Boolean(status?.vit.adminConfigured)}
                detail={status?.vit.adminProjectId || "Not set"}
              />
              <StatusRow
                label="Resend Email (Receipts & Credentials)"
                ok={Boolean(status?.vit.resendConfigured)}
                detail={status?.vit.resendConfigured ? "Configured" : "Not set"}
              />
              <StatusRow
                label="Cloudflare Stream (Live Classes)"
                ok={Boolean(status?.vit.cloudflareStreamConfigured)}
                detail={
                  status?.vit.cloudflareStreamConfigured
                    ? "Configured"
                    : "Optional / Not set"
                }
              />
              <StatusRow
                label="YouTube API (Portal Recordings)"
                ok={Boolean(status?.vit.youtubeConfigured)}
                detail={
                  status?.vit.youtubeConfigured
                    ? "Configured"
                    : "Optional / Not set"
                }
              />

              <div className="rounded-xl border border-border bg-muted/40 p-3">
                <p className="text-xs text-muted-foreground">Active Session</p>
                <p className="mt-0.5 font-medium text-foreground">
                  {vitUser
                    ? `${vitUser.fullName || vitUser.email} (${vitUser.role})`
                    : "Not signed in to Website 1"}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {vitUser ? (
                  <>
                    <Button asChild variant="outline" size="sm">
                      <Link href="/secure-admin/settings">
                        Open Institute Settings
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        await vitLogout();
                        toast.success("Signed out of Website 1");
                      }}
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out VIT
                    </Button>
                  </>
                ) : (
                  <Button
                    asChild
                    size="sm"
                    className="bg-[#6C3CE9] text-white hover:bg-[#5b2fd4]"
                  >
                    <Link href="/secure-admin/login">
                      <LogIn className="h-4 w-4" />
                      Sign in to Website 1
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Website 2 Settings Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-teal-700">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">
                      Website 2 · Vivexa Tech
                    </CardTitle>
                    <CardDescription>www.vivexatech.in</CardDescription>
                  </div>
                </div>
                <Badge variant="outline">Named App: vivexa</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <StatusRow
                label="Client SDK (NEXT_PUBLIC_VIVEXA_FIREBASE_*)"
                ok={Boolean(status?.vivexa.clientConfigured)}
                detail={status?.vivexa.clientProjectId || "Not set"}
              />
              <StatusRow
                label="Admin SDK (VIVEXA_FIREBASE_* / FIREBASE_*)"
                ok={Boolean(status?.vivexa.adminConfigured)}
                detail={status?.vivexa.adminProjectId || "Not set"}
              />

              <div className="rounded-xl border border-border bg-muted/40 p-3">
                <p className="text-xs text-muted-foreground">Active Session</p>
                <p className="mt-0.5 font-medium text-foreground">
                  {vivexaUser
                    ? `${vivexaAdmin?.displayName || vivexaUser.email}`
                    : "Not signed in to Website 2"}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {vivexaUser ? (
                  <>
                    <Button asChild variant="outline" size="sm">
                      <Link href="/users">Users & Access</Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link href="/departments">Departments</Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        await vivexaLogout();
                        toast.success("Signed out of Website 2");
                      }}
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out Tech
                    </Button>
                  </>
                ) : (
                  <Button asChild size="sm">
                    <Link href="/login">
                      <LogIn className="h-4 w-4" />
                      Sign in to Website 2
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Shared Cloudinary */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Cloud className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  Shared Cloudinary Configuration
                </CardTitle>
                <CardDescription>
                  Single Cloudinary account shared across both websites without
                  exposing API secrets to the browser.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3 text-sm">
            <StatusRow
              label="Cloud Name"
              ok={Boolean(status?.cloudinary.cloudName)}
              detail={status?.cloudinary.cloudName || "Not set"}
            />
            <StatusRow
              label="Unsigned Upload Preset"
              ok={Boolean(status?.cloudinary.hasUploadPreset)}
              detail={
                status?.cloudinary.hasUploadPreset ? "Configured" : "Not set"
              }
            />
            <StatusRow
              label="Signed Server API"
              ok={Boolean(status?.cloudinary.hasSignedCredentials)}
              detail={
                status?.cloudinary.hasSignedCredentials
                  ? "Configured"
                  : "Optional / Not set"
              }
            />
          </CardContent>
        </Card>

        {/* Hosting & Existing Endpoint Continuity */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">
                  Hosting & External Endpoint Continuity
                </CardTitle>
                <CardDescription>
                  Hosted on the existing admin.vivexatech.in Vercel deployment
                  with zero additional hosting costs.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border p-3.5">
                <p className="font-medium text-foreground flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Website 2 QR Verification
                </p>
                <p className="mt-1 text-xs">
                  Employee ID card QR codes remain active at{" "}
                  <code>/verify/[employeeId]</code> and{" "}
                  <code>/api/verify/[employeeId]</code>.
                </p>
              </div>
              <div className="rounded-xl border border-border p-3.5">
                <p className="font-medium text-foreground flex items-center gap-1.5">
                  <Database className="h-4 w-4 text-[#6C3CE9]" />
                  Website 1 Student Test Grading & Recordings
                </p>
                <p className="mt-1 text-xs">
                  <code>/api/student/grade-test</code> (with CORS) and{" "}
                  <code>/api/portal/recordings</code> are preserved on this
                  server. Attach <code>vitpanel.vivexatech.in</code> to this
                  Vercel project once verified before retiring the old panel.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <ExternalLink className="h-3.5 w-3.5" />
              <span>
                No private keys, service accounts, or Cloudinary API secrets are
                exposed to client components.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </UnifiedShell>
  );
}

function StatusRow({
  label,
  ok,
  detail,
}: {
  label: string;
  ok: boolean;
  detail: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="truncate font-mono text-xs font-medium text-foreground">
          {detail}
        </p>
      </div>
      <span
        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
          ok
            ? "bg-emerald-50 text-emerald-700"
            : "bg-amber-50 text-amber-700"
        }`}
      >
        <CheckCircle2 className="h-3 w-3" />
        {ok ? "Ready" : "Pending"}
      </span>
    </div>
  );
}
