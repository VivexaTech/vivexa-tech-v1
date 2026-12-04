"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  CheckCircle2,
  Edit,
  Eye,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { UnifiedShell } from "@/components/layout/unified-shell";
import { useAuth } from "@/contexts/auth-context";
import { getAnyFirebaseIdToken } from "@/lib/unified-session-client";
import { isPrimarySuperAdminEmail } from "@/lib/unified-constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { UnifiedUser } from "@/types/unified-auth";

export default function UnifiedUsersPage() {
  const router = useRouter();
  const {
    user: vivexaUser,
    isPrimarySuperAdmin,
    isGlobalSuperAdmin,
    loading: authLoading,
  } = useAuth();

  const [users, setUsers] = useState<UnifiedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [migrating, setMigrating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [orgFilter, setOrgFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<UnifiedUser | null>(null);

  const authorized = isPrimarySuperAdmin || isGlobalSuperAdmin;

  const loadUsers = useCallback(async () => {
    setErrorMsg(null);
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) {
        setErrorMsg("Sign in as Global Super Admin to inspect unified users.");
        setUsers([]);
        return;
      }

      const res = await fetch("/api/unified/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to load unified user directory.");
      }
      setUsers(Array.isArray(data.users) ? data.users : []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      if (authorized) {
        setLoading(true);
        return loadUsers();
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [authLoading, authorized, loadUsers, vivexaUser]);

  const handleMigrate = async () => {
    setMigrating(true);
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const res = await fetch("/api/unified/migrate", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Migration failed.");
      toast.success(
        `Migration complete: ${data.totalUnifiedUsers} unified records (${data.importedFromVivexa} from Vivexa, ${data.importedFromVit} from VIT, ${data.mergedDualOrg} dual-org linked).`,
      );
      await loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Migration failed.");
    } finally {
      setMigrating(false);
    }
  };

  const handleStatusChange = async (
    email: string,
    status: "active" | "suspended",
  ) => {
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const res = await fetch(
        `/api/unified/users/${encodeURIComponent(email)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ action: "set_status", status }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Status update failed.");
      toast.success(`User ${status === "active" ? "reactivated" : "suspended"}.`);
      await loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const handleRemoveOrg = async (email: string, organization: "vivexa" | "vit") => {
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const res = await fetch(
        `/api/unified/users/${encodeURIComponent(email)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ action: "remove_org", organization }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to remove membership.");
      toast.success(
        `Removed ${organization === "vivexa" ? "Vivexa Tech" : "VIT"} membership cleanly.`,
      );
      await loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove access.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const res = await fetch(
        `/api/unified/users/${encodeURIComponent(deleteTarget.email)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Delete failed.");
      toast.success(`Removed ${deleteTarget.displayName}`);
      setDeleteTarget(null);
      await loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.displayName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.jobTitle && u.jobTitle.toLowerCase().includes(q));

    const hasV = u.organizations.vivexa.enabled;
    const hasT = u.organizations.vit.enabled;
    const matchesOrg =
      orgFilter === "all" ||
      (orgFilter === "both" && hasV && hasT) ||
      (orgFilter === "vivexa" && hasV) ||
      (orgFilter === "vit" && hasT);

    const matchesStatus = statusFilter === "all" || u.status === statusFilter;
    return matchesSearch && matchesOrg && matchesStatus;
  });

  if (!authLoading && !authorized) {
    return (
      <UnifiedShell>
        <div className="mx-auto max-w-lg py-16 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Global Super Admin Required
          </h1>
          <p className="text-sm text-muted-foreground">
            Unified multi-organization identity management is restricted to the Primary Super Admin (<code>vivek38@gmail.com</code>) or appointed Global Super Admins.
          </p>
          <Button asChild variant="outline">
            <Link href="/">Return to Overview</Link>
          </Button>
        </div>
      </UnifiedShell>
    );
  }

  return (
    <UnifiedShell>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
                Unified Multi-Org User Management
              </h1>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage single login identities and organization-specific permissions across Vivexa Tech &amp; VIT.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={handleMigrate}
              disabled={migrating || loading}
            >
              <ArrowLeftRight
                className={`mr-2 h-4 w-4 ${migrating ? "animate-spin" : ""}`}
              />
              {migrating ? "Migrating..." : "Sync Legacy Accounts"}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={loadUsers}
              disabled={loading}
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button asChild>
              <Link href="/global-settings/users/new">
                <Plus className="mr-2 h-4 w-4" />
                Add Unified User
              </Link>
            </Button>
          </div>
        </div>

        {errorMsg ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            {errorMsg}
          </div>
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or title..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Select value={orgFilter} onValueChange={setOrgFilter}>
              <SelectTrigger className="w-[170px]">
                <SelectValue placeholder="Organization" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Organizations</SelectItem>
                <SelectItem value="both">Both Organizations</SelectItem>
                <SelectItem value="vivexa">Vivexa Tech</SelectItem>
                <SelectItem value="vit">VIT Only/Member</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="revoked">Revoked</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-56 w-full rounded-2xl" />
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-5 py-3.5">Assigned Organizations</th>
                    <th className="px-5 py-3.5">Organization Roles</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 hidden lg:table-cell">Created / Last Login</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-12 text-center text-muted-foreground"
                      >
                        No users matched your filters. Click &quot;Sync Legacy Accounts&quot; to import existing users or add a new user.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((u) => {
                      const isPrimary = isPrimarySuperAdminEmail(u.email);
                      return (
                        <tr key={u.email} className="hover:bg-muted/20 transition-colors">
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-foreground">
                                {u.displayName}
                              </span>
                              {isPrimary ? (
                                <Badge className="bg-primary text-primary-foreground text-[10px]">
                                  Primary Super Admin
                                </Badge>
                              ) : u.isGlobalSuperAdmin ? (
                                <Badge variant="outline" className="text-[10px] border-primary/40 text-primary">
                                  Global Super Admin
                                </Badge>
                              ) : null}
                            </div>
                            <p className="text-xs text-muted-foreground">{u.email}</p>
                            {u.jobTitle ? (
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {u.jobTitle}
                              </p>
                            ) : null}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex flex-wrap gap-1.5">
                              {u.organizations.vivexa.enabled ? (
                                <Badge className="bg-emerald-50 text-teal-800 border border-teal-200 text-[11px]">
                                  Vivexa Tech
                                </Badge>
                              ) : null}
                              {u.organizations.vit.enabled ? (
                                <Badge className="bg-[#EDE7FF] text-[#6C3CE9] border border-[#6C3CE9]/25 text-[11px]">
                                  VIT
                                </Badge>
                              ) : null}
                            </div>
                          </td>

                          <td className="px-5 py-4 text-xs">
                            <div className="space-y-1">
                              {u.organizations.vivexa.enabled ? (
                                <p>
                                  <span className="font-medium text-teal-700">Vivexa:</span>{" "}
                                  {u.organizations.vivexa.isSuperAdmin
                                    ? "Super Admin"
                                    : u.organizations.vivexa.roleLabel ||
                                      (u.organizations.vivexa.departments.length
                                        ? u.organizations.vivexa.departments.join(", ")
                                        : "Custom")}
                                </p>
                              ) : null}
                              {u.organizations.vit.enabled ? (
                                <p>
                                  <span className="font-medium text-[#6C3CE9]">VIT:</span>{" "}
                                  {u.organizations.vit.roleLabel || u.organizations.vit.role}
                                </p>
                              ) : null}
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <Badge
                              variant={u.status === "active" ? "outline" : "destructive"}
                              className={
                                u.status === "active"
                                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                                  : ""
                              }
                            >
                              {u.status}
                            </Badge>
                          </td>

                          <td className="px-5 py-4 hidden lg:table-cell text-xs text-muted-foreground">
                            <div>
                              Created: {new Date(u.createdAt).toLocaleDateString("en-GB")}
                            </div>
                            <div>
                              Last Login:{" "}
                              {u.lastLoginAt
                                ? new Date(u.lastLoginAt).toLocaleString("en-GB", {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : "Never"}
                            </div>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuLabel>Manage Access</DropdownMenuLabel>
                                <DropdownMenuItem
                                  onClick={() =>
                                    router.push(
                                      `/global-settings/users/${encodeURIComponent(u.email)}`,
                                    )
                                  }
                                >
                                  <Eye className="mr-2 h-4 w-4" /> View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    router.push(
                                      `/global-settings/users/${encodeURIComponent(u.email)}/edit`,
                                    )
                                  }
                                >
                                  <Edit className="mr-2 h-4 w-4" /> Edit Org Access &amp; Roles
                                </DropdownMenuItem>

                                {!isPrimary ? (
                                  <>
                                    <DropdownMenuSeparator />
                                    {u.status !== "active" ? (
                                      <DropdownMenuItem
                                        onClick={() => handleStatusChange(u.email, "active")}
                                      >
                                        <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-600" />
                                        Reactivate User
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem
                                        onClick={() => handleStatusChange(u.email, "suspended")}
                                      >
                                        <UserX className="mr-2 h-4 w-4 text-amber-600" />
                                        Suspend User
                                      </DropdownMenuItem>
                                    )}

                                    {u.organizations.vivexa.enabled &&
                                    u.organizations.vit.enabled ? (
                                      <>
                                        <DropdownMenuItem
                                          onClick={() => handleRemoveOrg(u.email, "vivexa")}
                                        >
                                          Remove Vivexa Tech Only
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          onClick={() => handleRemoveOrg(u.email, "vit")}
                                        >
                                          Remove VIT Only
                                        </DropdownMenuItem>
                                      </>
                                    ) : null}

                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      className="text-destructive focus:text-destructive"
                                      onClick={() => setDeleteTarget(u)}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" /> Delete User
                                    </DropdownMenuItem>
                                  </>
                                ) : null}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {deleteTarget ? (
          <AlertDialog
            open
            onOpenChange={(open) => !open && setDeleteTarget(null)}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Unified User</AlertDialogTitle>
                <AlertDialogDescription>
                  Remove <strong>{deleteTarget.displayName}</strong> ({deleteTarget.email}) from centralized access and disable their sessions across assigned organizations?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={handleDelete}
                >
                  Confirm Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : null}
      </div>
    </UnifiedShell>
  );
}
