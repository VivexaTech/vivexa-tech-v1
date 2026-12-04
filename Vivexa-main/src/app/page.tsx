"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Cloud,
  Database,
  FolderKanban,
  Globe,
  GraduationCap,
  Inbox,
  Lock,
  LogIn,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { collection, getCountFromServer } from "firebase/firestore";
import { UnifiedShell } from "@/components/layout/unified-shell";
import { useAuth as useVitAuth } from "@/context/vit/AuthContext";
import { useAuth as useVivexaAuth } from "@/contexts/auth-context";
import { getVitDb, isVitFirebaseConfigured } from "@/lib/vit/firebase";
import { getClientDb, isVivexaFirebaseConfigured } from "@/lib/firebase/client";
import { WEBSITES } from "@/lib/sites";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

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

type VitSummary = {
  students: number;
  courses: number;
  admissions: number;
  certificates: number;
};

type VivexaSummary = {
  employees: number;
  projects: number;
  services: number;
  applications: number;
};

export default function UnifiedOverviewPage() {
  const { user: vitUser, loading: vitLoading } = useVitAuth();
  const {
    user: vivexaUser,
    adminUser: vivexaAdmin,
    unifiedSession,
    hasVivexaAccess,
    hasVitAccess,
    isPrimarySuperAdmin,
    isGlobalSuperAdmin,
    loading: vivexaLoading,
  } = useVivexaAuth();

  const anySignedIn = Boolean(vivexaUser || vitUser);
  const showVitCard =
    !anySignedIn ||
    isPrimarySuperAdmin ||
    isGlobalSuperAdmin ||
    (unifiedSession ? hasVitAccess : Boolean(vitUser));
  const showVivexaCard =
    !anySignedIn ||
    isPrimarySuperAdmin ||
    isGlobalSuperAdmin ||
    (unifiedSession ? hasVivexaAccess : Boolean(vivexaUser));

  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [vitStats, setVitStats] = useState<VitSummary | null>(null);
  const [vivexaStats, setVivexaStats] = useState<VivexaSummary | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/system/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SystemStatus | null) => {
        if (active && data) setStatus(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!vitUser || !isVitFirebaseConfigured()) {
      return;
    }
    let active = true;
    const loadVit = async () => {
      try {
        const db = getVitDb();
        const [students, courses, admissions, certificates] = await Promise.all([
          getCountFromServer(collection(db, "students")),
          getCountFromServer(collection(db, "courses")),
          getCountFromServer(collection(db, "admissions")),
          getCountFromServer(collection(db, "certificates")),
        ]);
        if (active) {
          setVitStats({
            students: students.data().count,
            courses: courses.data().count,
            admissions: admissions.data().count,
            certificates: certificates.data().count,
          });
        }
      } catch {
        if (active) setVitStats(null);
      }
    };
    void loadVit();
    return () => {
      active = false;
    };
  }, [vitUser]);

  useEffect(() => {
    if (!vivexaUser || !isVivexaFirebaseConfigured()) {
      return;
    }
    let active = true;
    const loadVivexa = async () => {
      try {
        const db = getClientDb();
        const [employees, projects, services, applications] = await Promise.all([
          getCountFromServer(collection(db, "employees")),
          getCountFromServer(collection(db, "projects")),
          getCountFromServer(collection(db, "services")),
          getCountFromServer(collection(db, "careerApplications")),
        ]);
        if (active) {
          setVivexaStats({
            employees: employees.data().count,
            projects: projects.data().count,
            services: services.data().count,
            applications: applications.data().count,
          });
        }
      } catch {
        if (active) setVivexaStats(null);
      }
    };
    void loadVivexa();
    return () => {
      active = false;
    };
  }, [vivexaUser]);

  const activeVitStats = vitUser ? vitStats : null;
  const activeVivexaStats = vivexaUser ? vivexaStats : null;

  return (
    <UnifiedShell>
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>
                Multi-Firebase Isolated Workspace · Shared Cloudinary Storage
              </span>
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
              Unified Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage Website 1 (Vivexa Institute of Technology) and Website 2
              (Vivexa Tech) independently from one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPrimarySuperAdmin || isGlobalSuperAdmin ? (
              <Button asChild>
                <Link href="/global-settings/users">
                  <ShieldCheck className="h-4 w-4" />
                  Unified User Management
                </Link>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href="/global-settings">
                <SlidersHorizontal className="h-4 w-4" />
                Global Settings
              </Link>
            </Button>
          </div>
        </div>

        {/* Website 1 and Website 2 Side-by-Side (filtered by org membership) */}
        <div
          className={
            showVitCard && showVivexaCard
              ? "grid gap-6 lg:grid-cols-2"
              : "grid gap-6 max-w-2xl"
          }
        >
          {/* Website 1: Vivexa Institute of Technology */}
          {showVitCard ? (
          <Card className="overflow-hidden border-border/90 shadow-soft">
            <div className="h-1.5 w-full brand-gradient" />
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EDE7FF] text-[#6C3CE9]">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">
                      {WEBSITES.vit.label}
                    </CardTitle>
                    <CardDescription>{WEBSITES.vit.domain}</CardDescription>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={
                    vitUser
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-700"
                  }
                >
                  {vitLoading
                    ? "Checking..."
                    : vitUser
                      ? `Signed in (${vitUser.role || "Admin"})`
                      : "Sign in required"}
                </Badge>
              </div>
              <p className="pt-2 text-sm text-muted-foreground">
                {WEBSITES.vit.description}
              </p>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs">
                <Database className="h-3.5 w-3.5 text-[#6C3CE9]" />
                <span className="font-medium text-foreground">
                  Firebase Project:
                </span>
                <span className="font-mono text-muted-foreground">
                  {status?.vit.clientProjectId ||
                    (status?.vit.clientConfigured
                      ? "Configured"
                      : "Pending env config")}
                </span>
              </div>

              {vitUser ? (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <MiniMetric
                      label="Students"
                      value={activeVitStats?.students ?? "—"}
                    />
                    <MiniMetric
                      label="Courses"
                      value={activeVitStats?.courses ?? "—"}
                    />
                    <MiniMetric
                      label="Admissions"
                      value={activeVitStats?.admissions ?? "—"}
                    />
                    <MiniMetric
                      label="Certificates"
                      value={activeVitStats?.certificates ?? "—"}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <QuickTile
                      href="/secure-admin/courses"
                      icon={BookOpen}
                      label="Courses"
                    />
                    <QuickTile
                      href="/secure-admin/students"
                      icon={Users}
                      label="Students"
                    />
                    <QuickTile
                      href="/secure-admin/certificates"
                      icon={Award}
                      label="Certificates"
                    />
                    <QuickTile
                      href="/secure-admin/admissions"
                      icon={GraduationCap}
                      label="Admissions"
                    />
                    <QuickTile
                      href="/secure-admin/fees"
                      icon={Database}
                      label="Fees"
                    />
                    <QuickTile
                      href="/secure-admin/settings"
                      icon={Settings}
                      label="VIT Settings"
                    />
                  </div>

                  <Button
                    asChild
                    className="w-full bg-[#6C3CE9] text-white hover:bg-[#5b2fd4]"
                  >
                    <Link href="/secure-admin">
                      Open Website 1 Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </>
              ) : (
                <div className="space-y-4 rounded-2xl border border-dashed border-border bg-muted/30 p-5 text-center">
                  <Lock className="mx-auto h-7 w-7 text-[#6C3CE9]" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">
                      Website 1 session is separate
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Sign in with your VIT Firebase admin account to manage
                      students, admissions, courses, fees, and live classes.
                    </p>
                  </div>
                  <Button
                    asChild
                    className="w-full bg-[#6C3CE9] text-white hover:bg-[#5b2fd4]"
                  >
                    <Link href="/secure-admin/login">
                      <LogIn className="h-4 w-4" />
                      Sign in to Website 1
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
          ) : null}

          {/* Website 2: Vivexa Tech */}
          {showVivexaCard ? (
          <Card className="overflow-hidden border-border/90 shadow-soft">
            <div className="h-1.5 w-full bg-teal-700" />
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-teal-700">
                    <Globe className="h-6 w-6" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">
                      {WEBSITES.vivexa.label}
                    </CardTitle>
                    <CardDescription>{WEBSITES.vivexa.domain}</CardDescription>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={
                    vivexaUser
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-700"
                  }
                >
                  {vivexaLoading
                    ? "Checking..."
                    : vivexaUser
                      ? vivexaAdmin?.isSuperAdmin
                        ? "Signed in (Super Admin)"
                        : "Signed in"
                      : "Sign in required"}
                </Badge>
              </div>
              <p className="pt-2 text-sm text-muted-foreground">
                {WEBSITES.vivexa.description}
              </p>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs">
                <Database className="h-3.5 w-3.5 text-teal-700" />
                <span className="font-medium text-foreground">
                  Firebase Project:
                </span>
                <span className="font-mono text-muted-foreground">
                  {status?.vivexa.clientProjectId ||
                    (status?.vivexa.clientConfigured
                      ? "Configured"
                      : "Pending env config")}
                </span>
              </div>

              {vivexaUser ? (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <MiniMetric
                      label="Employees"
                      value={activeVivexaStats?.employees ?? "—"}
                    />
                    <MiniMetric
                      label="Projects"
                      value={activeVivexaStats?.projects ?? "—"}
                    />
                    <MiniMetric
                      label="Services"
                      value={activeVivexaStats?.services ?? "—"}
                    />
                    <MiniMetric
                      label="Applications"
                      value={activeVivexaStats?.applications ?? "—"}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <QuickTile
                      href="/employees"
                      icon={Users}
                      label="Employees"
                    />
                    <QuickTile
                      href="/projects"
                      icon={FolderKanban}
                      label="Projects"
                    />
                    <QuickTile
                      href="/services"
                      icon={Briefcase}
                      label="Services"
                    />
                    <QuickTile
                      href="/countries"
                      icon={Globe}
                      label="Countries"
                    />
                    <QuickTile
                      href="/applications"
                      icon={Inbox}
                      label="Applications"
                    />
                    <QuickTile
                      href="/users"
                      icon={Settings}
                      label="Users & Access"
                    />
                  </div>

                  <Button asChild className="w-full">
                    <Link href="/dashboard">
                      Open Website 2 Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </>
              ) : (
                <div className="space-y-4 rounded-2xl border border-dashed border-border bg-muted/30 p-5 text-center">
                  <Lock className="mx-auto h-7 w-7 text-teal-700" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">
                      Website 2 session is separate
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Sign in with your Vivexa Tech Firebase admin account to
                      manage employees, ID cards, projects, services, and blogs.
                    </p>
                  </div>
                  <Button asChild className="w-full">
                    <Link href="/login">
                      <LogIn className="h-4 w-4" />
                      Sign in to Website 2
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
          ) : null}
        </div>

        {/* Shared Cloudinary & Isolation Summary */}
        <Card className="border-border/90 shadow-soft">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <Cloud className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base">
                    Shared Cloudinary & Infrastructure Status
                  </CardTitle>
                  <CardDescription>
                    Both websites continue using the same Cloudinary account with
                    strictly isolated Firebase databases.
                  </CardDescription>
                </div>
              </div>
              <Link
                href="/global-settings"
                className="text-xs font-medium text-primary hover:underline"
              >
                Inspect full configuration →
              </Link>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-muted/30 p-3.5">
              <p className="text-xs text-muted-foreground">
                Firebase Project Isolation
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {status?.isolated !== false
                  ? "Separate Projects Enforced"
                  : "Project Collision Detected!"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-3.5">
              <p className="text-xs text-muted-foreground">
                Shared Cloudinary Cloud
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-foreground">
                {status?.cloudinary.cloudName || "Not configured"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-3.5">
              <p className="text-xs text-muted-foreground">Hosting Model</p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                Unified Next.js App (Zero Extra Hosting)
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </UnifiedShell>
  );
}

function MiniMetric({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-display text-lg font-semibold text-foreground">
        {value}
      </p>
    </div>
  );
}

function QuickTile({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <span className="truncate">{label}</span>
    </Link>
  );
}
