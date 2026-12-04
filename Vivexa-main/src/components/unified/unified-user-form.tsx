"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Globe,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  isPrimarySuperAdminEmail,
  VIT_ALL_PERMISSIONS,
  VIT_ROLE_PRESETS,
  VIVEXA_ROLE_PRESETS,
} from "@/lib/unified-constants";
import { PermissionMatrix } from "@/components/shared/permission-matrix";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AppModule, PermissionLevel, UserStatus } from "@/types/auth";
import type { Permission, UserRole } from "@/types/rbac";
import type { Department } from "@/types/department";
import type {
  UnifiedUser,
  UnifiedUserUpsertInput,
} from "@/types/unified-auth";

const VIT_PERMISSION_LABELS: Record<Permission, string> = {
  dashboard: "Dashboard",
  manage_users: "Users",
  manage_students: "Students",
  manage_courses: "Courses",
  manage_admissions: "Admissions",
  manage_fees: "Fees & Receipts",
  manage_certificates: "Certificates",
  manage_tests: "Tests & Exams",
  manage_batches: "Batches",
  manage_classes: "Live Classes",
  manage_attendance: "Attendance",
  manage_assignments: "Assignments",
  manage_materials: "Study Materials",
  manage_recordings: "Recordings",
  manage_enquiries: "Enquiries",
  manage_settings: "VIT Settings",
  view_reports: "Analytics & Reports",
  view_audit_logs: "Audit Logs",
  manage_approvals: "Approvals",
  manage_leaves: "Leave Requests",
  manage_discounts: "Discounts",
  manage_notices: "Offers & Notices",
  manage_banners: "Website Banners",
};

interface UnifiedUserFormProps {
  mode: "create" | "edit";
  initialData?: UnifiedUser;
  departments: Department[];
  onSubmit: (
    data: UnifiedUserUpsertInput,
  ) => Promise<{ passwordResetLink?: string } | void>;
}

export function UnifiedUserForm({
  mode,
  initialData,
  departments,
  onSubmit,
}: UnifiedUserFormProps) {
  const router = useRouter();
  const isProtectedPrimary = isPrimarySuperAdminEmail(initialData?.email);

  const [displayName, setDisplayName] = useState(initialData?.displayName || "");
  const [email, setEmail] = useState(initialData?.email || "");
  const [jobTitle, setJobTitle] = useState(initialData?.jobTitle || "");
  const [status, setStatus] = useState<UserStatus>(
    isProtectedPrimary ? "active" : initialData?.status || "active",
  );
  const [isGlobalSuperAdmin, setIsGlobalSuperAdmin] = useState(
    isProtectedPrimary ? true : Boolean(initialData?.isGlobalSuperAdmin),
  );
  const [password, setPassword] = useState("");
  const [sendResetLink, setSendResetLink] = useState(false);

  // Organization 2: Vivexa Tech
  const [vivexaEnabled, setVivexaEnabled] = useState(
    isProtectedPrimary
      ? true
      : initialData
        ? initialData.organizations.vivexa.enabled
        : true,
  );
  const [vivexaSuperAdmin, setVivexaSuperAdmin] = useState(
    isProtectedPrimary
      ? true
      : Boolean(initialData?.organizations.vivexa.isSuperAdmin),
  );
  const [vivexaRoleLabel, setVivexaRoleLabel] = useState(
    initialData?.organizations.vivexa.roleLabel || "",
  );
  const [vivexaDepartments, setVivexaDepartments] = useState<string[]>(
    initialData?.organizations.vivexa.departments || [],
  );
  const [vivexaOverrides, setVivexaOverrides] = useState<
    Partial<Record<AppModule, PermissionLevel>>
  >(initialData?.organizations.vivexa.permissions || {});

  // Organization 1: VIT
  const [vitEnabled, setVitEnabled] = useState(
    isProtectedPrimary
      ? true
      : Boolean(initialData?.organizations.vit.enabled),
  );
  const [vitRole, setVitRole] = useState<UserRole>(
    isProtectedPrimary
      ? "Super Admin"
      : initialData?.organizations.vit.role || "Admin",
  );
  const [vitRoleLabel, setVitRoleLabel] = useState(
    initialData?.organizations.vit.roleLabel || "",
  );
  const [vitPermissions, setVitPermissions] = useState<Permission[]>(
    isProtectedPrimary
      ? VIT_ALL_PERMISSIONS
      : initialData?.organizations.vit.permissions ||
          VIT_ROLE_PRESETS.find((p) => p.id === "admin")?.permissions ||
          [],
  );

  const [saving, setSaving] = useState(false);
  const [resetLinkOutput, setResetLinkOutput] = useState<string | null>(null);

  const effectiveVivexaEnabled = isGlobalSuperAdmin || vivexaEnabled;
  const effectiveVitEnabled = isGlobalSuperAdmin || vitEnabled;

  const applyVivexaPreset = (presetId: string) => {
    const preset = VIVEXA_ROLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setVivexaSuperAdmin(preset.isSuperAdmin);
    setVivexaRoleLabel(preset.label);
    setVivexaDepartments(preset.departments);
  };

  const applyVitPreset = (presetId: string) => {
    const preset = VIT_ROLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setVitRole(preset.baseRole);
    setVitRoleLabel(preset.label);
    setVitPermissions([...preset.permissions]);
  };

  const toggleDepartment = (deptId: string) => {
    setVivexaDepartments((prev) =>
      prev.includes(deptId) ? prev.filter((id) => id !== deptId) : [...prev, deptId],
    );
  };

  const toggleVitPermission = (perm: Permission) => {
    setVitPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error("Display name is required.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      toast.error("Valid email address is required.");
      return;
    }
    if (!effectiveVivexaEnabled && !effectiveVitEnabled) {
      toast.error("Select at least one organization for this user.");
      return;
    }
    if (password && password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    setSaving(true);
    setResetLinkOutput(null);
    try {
      const result = await onSubmit({
        displayName: displayName.trim(),
        email: email.trim().toLowerCase(),
        jobTitle: jobTitle.trim() || undefined,
        status: isProtectedPrimary ? "active" : status,
        ...(password ? { password } : {}),
        sendResetLink,
        isGlobalSuperAdmin: isProtectedPrimary ? true : isGlobalSuperAdmin,
        organizations: {
          vivexa: {
            enabled: effectiveVivexaEnabled,
            isSuperAdmin:
              isProtectedPrimary || isGlobalSuperAdmin ? true : vivexaSuperAdmin,
            roleLabel: vivexaRoleLabel.trim() || undefined,
            departments:
              vivexaDepartments.length > 0
                ? vivexaDepartments
                : isProtectedPrimary || isGlobalSuperAdmin
                  ? ["management"]
                  : [],
            permissions: vivexaOverrides,
          },
          vit: {
            enabled: effectiveVitEnabled,
            role: isProtectedPrimary || isGlobalSuperAdmin ? "Super Admin" : vitRole,
            roleLabel: vitRoleLabel.trim() || undefined,
            permissions:
              isProtectedPrimary || isGlobalSuperAdmin
                ? VIT_ALL_PERMISSIONS
                : vitPermissions,
            assignedBatchIds: initialData?.organizations.vit.assignedBatchIds || [],
            staffId: initialData?.organizations.vit.staffId,
          },
        },
      });

      if (result && typeof result === "object" && result.passwordResetLink) {
        setResetLinkOutput(result.passwordResetLink);
        toast.success("User saved and password setup link generated.");
      } else {
        toast.success(
          mode === "create"
            ? "Unified user created successfully."
            : "Unified user updated successfully.",
        );
        router.push("/global-settings/users");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save user.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {isProtectedPrimary ? (
        <div className="flex items-start gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-4 text-sm">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="font-semibold text-foreground">
              Protected Primary Super Admin Account
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <code>{initialData?.email}</code> always retains unrestricted Global Super Admin access to both Vivexa Tech and VIT and cannot be suspended, demoted, or deleted.
            </p>
          </div>
        </div>
      ) : null}

      {/* 1. Identity & Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserIcon className="h-5 w-5 text-primary" />
            <CardTitle>Single Login Identity</CardTitle>
          </div>
          <CardDescription>
            One email &amp; login identity can be granted access to Vivexa Tech, VIT, or both organizations simultaneously.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="unified-name">Full Name *</Label>
              <Input
                id="unified-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="unified-email">Email Address *</Label>
              <Input
                id="unified-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@vivexatech.in"
                disabled={mode === "edit"}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="unified-title">Job Title / Designation</Label>
              <Input
                id="unified-title"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Admission Manager / HR Lead"
              />
            </div>

            <div className="space-y-2">
              <Label>Account Status</Label>
              <Select
                value={status}
                disabled={isProtectedPrimary}
                onValueChange={(v) => setStatus(v as UserStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active (Login Enabled)</SelectItem>
                  <SelectItem value="suspended">Suspended (Blocked Everywhere)</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="revoked">Revoked</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="unified-password">
                {mode === "create"
                  ? "Initial Password (Optional)"
                  : "Reset / Update Password (Optional)"}
              </Label>
              <Input
                id="unified-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2.5 text-sm text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendResetLink}
                  onChange={(e) => setSendResetLink(e.target.checked)}
                  className="h-4 w-4 rounded border-border"
                />
                <span>
                  Generate password setup / reset link after saving
                </span>
              </label>
            </div>
          </div>

          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isGlobalSuperAdmin}
                disabled={isProtectedPrimary}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setIsGlobalSuperAdmin(checked);
                  if (checked) {
                    setVivexaEnabled(true);
                    setVivexaSuperAdmin(true);
                    setVitEnabled(true);
                    setVitRole("Super Admin");
                    setVitPermissions(VIT_ALL_PERMISSIONS);
                  }
                }}
                className="mt-1 h-4 w-4 rounded border-border"
              />
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold text-foreground">
                    Global Super Admin (Both Organizations)
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Grants unrestricted Super Admin permissions across both Vivexa Tech and VIT as well as unified user administration.
                </p>
              </div>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* 2. Organization Access Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Organization Access &amp; Independent Roles</CardTitle>
          <CardDescription>
            Select one or both organizations. Roles and permissions are configured independently per organization.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label
              className={`flex items-start gap-3 rounded-2xl border p-4 cursor-pointer transition-colors ${
                effectiveVivexaEnabled
                  ? "border-teal-600 bg-emerald-50/40 dark:bg-emerald-950/20"
                  : "border-border bg-card"
              }`}
            >
              <input
                type="checkbox"
                checked={effectiveVivexaEnabled}
                disabled={isProtectedPrimary || isGlobalSuperAdmin}
                onChange={(e) => setVivexaEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border"
              />
              <div>
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-teal-700" />
                  <span className="font-semibold text-foreground">Vivexa Tech</span>
                  <Badge variant="outline" className="text-[10px]">
                    Website 2
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Employees, internship letters, projects, blogs, careers, and SEO modules.
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-2xl border p-4 cursor-pointer transition-colors ${
                effectiveVitEnabled
                  ? "border-[#6C3CE9] bg-[#EDE7FF]/35 dark:bg-[#6C3CE9]/10"
                  : "border-border bg-card"
              }`}
            >
              <input
                type="checkbox"
                checked={effectiveVitEnabled}
                disabled={isProtectedPrimary || isGlobalSuperAdmin}
                onChange={(e) => setVitEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border"
              />
              <div>
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-[#6C3CE9]" />
                  <span className="font-semibold text-foreground">
                    Vivexa Institute of Technology (VIT)
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    Website 1
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Students, admissions, batches, fees, attendance, exams, and VIT certificates.
                </p>
              </div>
            </label>
          </div>

          {/* Vivexa Tech Role Configuration */}
          {effectiveVivexaEnabled ? (
            <div className="space-y-4 rounded-2xl border border-teal-600/25 bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Globe className="h-5 w-5 text-teal-700" />
                  <div>
                    <h3 className="font-semibold text-foreground">
                      Vivexa Tech Role &amp; Permissions
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Configure departments and module-level overrides for Website 2.
                    </p>
                  </div>
                </div>
                {!isGlobalSuperAdmin && !isProtectedPrimary ? (
                  <div className="flex flex-wrap gap-1.5">
                    {VIVEXA_ROLE_PRESETS.map((preset) => (
                      <Button
                        key={preset.id}
                        type="button"
                        size="sm"
                        variant={vivexaRoleLabel === preset.label ? "default" : "outline"}
                        className="h-7 text-xs"
                        onClick={() => applyVivexaPreset(preset.id)}
                      >
                        {preset.label}
                      </Button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Vivexa Tech Role Label</Label>
                  <Input
                    value={vivexaRoleLabel}
                    onChange={(e) => setVivexaRoleLabel(e.target.value)}
                    placeholder="e.g. HR Manager, Content Manager, Super Admin"
                    disabled={isProtectedPrimary || isGlobalSuperAdmin}
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2.5 text-sm font-medium text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isProtectedPrimary || isGlobalSuperAdmin || vivexaSuperAdmin}
                      disabled={isProtectedPrimary || isGlobalSuperAdmin}
                      onChange={(e) => setVivexaSuperAdmin(e.target.checked)}
                      className="h-4 w-4 rounded border-border"
                    />
                    <span>Vivexa Tech Organization Super Admin</span>
                  </label>
                </div>
              </div>

              {!isProtectedPrimary && !isGlobalSuperAdmin && !vivexaSuperAdmin ? (
                <>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5" />
                      Assigned Departments
                    </Label>
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {departments.map((dept) => {
                        const checked = vivexaDepartments.includes(dept.id);
                        return (
                          <label
                            key={dept.id}
                            className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs cursor-pointer ${
                              checked
                                ? "border-primary bg-primary/5"
                                : "border-border bg-muted/20"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleDepartment(dept.id)}
                              className="mt-0.5 h-3.5 w-3.5 rounded"
                            />
                            <div>
                              <p className="font-semibold text-foreground">{dept.name}</p>
                              <p className="text-muted-foreground line-clamp-1">
                                {dept.description}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Vivexa Module Permission Overrides</Label>
                    <PermissionMatrix
                      value={vivexaOverrides}
                      onChange={setVivexaOverrides}
                      allowInherit
                    />
                  </div>
                </>
              ) : null}
            </div>
          ) : null}

          {/* VIT Role Configuration */}
          {effectiveVitEnabled ? (
            <div className="space-y-4 rounded-2xl border border-[#6C3CE9]/30 bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-[#6C3CE9]" />
                  <div>
                    <h3 className="font-semibold text-foreground">
                      VIT Role &amp; Module Permissions
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Pick a role preset (like Admission Manager or Super Admin) and fine-tune VIT capabilities.
                    </p>
                  </div>
                </div>
                {!isGlobalSuperAdmin && !isProtectedPrimary ? (
                  <div className="flex flex-wrap gap-1.5">
                    {VIT_ROLE_PRESETS.map((preset) => (
                      <Button
                        key={preset.id}
                        type="button"
                        size="sm"
                        variant={vitRoleLabel === preset.label ? "default" : "outline"}
                        className="h-7 text-xs"
                        onClick={() => applyVitPreset(preset.id)}
                      >
                        {preset.label}
                      </Button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>VIT Base Role</Label>
                  <Select
                    value={vitRole}
                    disabled={isProtectedPrimary || isGlobalSuperAdmin}
                    onValueChange={(v) => setVitRole(v as UserRole)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Super Admin">Super Admin</SelectItem>
                      <SelectItem value="Admin">Admin Department</SelectItem>
                      <SelectItem value="Trainer">Teaching Team (Trainer)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>VIT Role Label</Label>
                  <Input
                    value={vitRoleLabel}
                    onChange={(e) => setVitRoleLabel(e.target.value)}
                    placeholder="e.g. Admission Manager"
                    disabled={isProtectedPrimary || isGlobalSuperAdmin}
                  />
                </div>
              </div>

              {!isProtectedPrimary && !isGlobalSuperAdmin && vitRole !== "Super Admin" ? (
                <div className="space-y-2">
                  <Label>Allowed VIT Modules ({vitPermissions.length} selected)</Label>
                  <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
                    {VIT_ALL_PERMISSIONS.map((perm) => {
                      const active = vitPermissions.includes(perm);
                      return (
                        <label
                          key={perm}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer ${
                            active
                              ? "border-[#6C3CE9] bg-[#EDE7FF]/45 text-foreground font-medium"
                              : "border-border bg-muted/20 text-muted-foreground"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() => toggleVitPermission(perm)}
                            className="h-3.5 w-3.5 rounded"
                          />
                          <span className="truncate">
                            {VIT_PERMISSION_LABELS[perm] || perm}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {resetLinkOutput ? (
        <div className="space-y-2 rounded-2xl border border-emerald-500/30 bg-emerald-50/60 p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold text-emerald-900">
            <KeyRound className="h-4 w-4" />
            Password Setup Link Generated
          </p>
          <p className="text-xs text-emerald-800 break-all font-mono">
            {resetLinkOutput}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(resetLinkOutput);
                toast.success("Reset link copied");
              }}
            >
              Copy Link
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => router.push("/global-settings/users")}
            >
              Done &amp; Return to Directory
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {mode === "create" ? "Create Unified User" : "Save Access & Permissions"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/global-settings/users")}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
