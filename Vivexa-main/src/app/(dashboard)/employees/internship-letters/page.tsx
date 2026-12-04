"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  Download,
  ExternalLink,
  Eye,
  FileText,
  History,
  MoreHorizontal,
  PenLine,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageTransition } from "@/components/layout/page-transition";
import { IssueInternshipLetterDialog } from "@/components/employees/issue-internship-letter-dialog";
import { useAuth } from "@/contexts/auth-context";
import { getEmployees } from "@/lib/firebase/employees";
import { getAnyFirebaseIdToken } from "@/lib/unified-session-client";
import {
  downloadInternshipCertificatePdf,
  triggerInternshipCertificateIssue,
} from "@/lib/internship-letter-client";
import { formatReadableDate } from "@/lib/internship-letter-defaults";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Employee } from "@/types/employee";
import type { InternshipCertificateRecord } from "@/types/internship-certificate";

export default function InternshipLettersPage() {
  const { can } = useAuth();
  const canWrite = can("employees", "write");
  const canCorrect = can("employees", "full") || can("employees", "approve");
  const canDelete = can("employees", "delete");

  const [certificates, setCertificates] = useState<InternshipCertificateRecord[]>(
    [],
  );
  const [interns, setInterns] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Issue dialog
  const [issueOpen, setIssueOpen] = useState(false);

  // Inspection, Correction & Delete modals
  const [inspectTarget, setInspectTarget] =
    useState<InternshipCertificateRecord | null>(null);
  const [correctionTarget, setCorrectionTarget] =
    useState<InternshipCertificateRecord | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<InternshipCertificateRecord | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [deletingCert, setDeletingCert] = useState(false);
  const [correctionReason, setCorrectionReason] = useState("");
  const [corrDept, setCorrDept] = useState("");
  const [corrStart, setCorrStart] = useState("");
  const [corrEnd, setCorrEnd] = useState("");
  const [submittingCorrection, setSubmittingCorrection] = useState(false);

  const loadData = useCallback(async () => {
    setErrorMsg(null);
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) {
        setErrorMsg("Sign in with Vivexa Tech access to view internship letters.");
        return;
      }

      const [certRes, empList] = await Promise.all([
        fetch("/api/vivexa/internship-certificates", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        getEmployees().catch(() => []),
      ]);

      setInterns(empList.filter((e) => e.employeeType === "Intern"));

      const payload = await certRes.json().catch(() => ({}));
      if (!certRes.ok) {
        throw new Error(
          payload.error || "Failed to load internship certificate registry.",
        );
      }
      setCertificates(Array.isArray(payload.certificates) ? payload.certificates : []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load registry.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      return loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificates.filter((c) => {
      const matchSearch =
        !q ||
        c.certificateId.toLowerCase().includes(q) ||
        c.internNameSnapshot.toLowerCase().includes(q) ||
        c.departmentSnapshot.toLowerCase().includes(q);
      const matchStatus = statusFilter === "all" || c.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [certificates, search, statusFilter]);

  const handleDownload = async (
    cert: InternshipCertificateRecord,
    mode: "download" | "reissue",
  ) => {
    try {
      await downloadInternshipCertificatePdf(cert.certificateId, mode);
      toast.success(
        mode === "reissue"
          ? `Reissued original PDF for ${cert.certificateId}`
          : `Downloaded ${cert.certificateId}.pdf`,
      );
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "PDF download failed.");
    }
  };

  const handleCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionTarget) return;
    if (!correctionReason.trim()) {
      toast.error("Please enter a reason for issuing a corrected replacement.");
      return;
    }

    setSubmittingCorrection(true);
    try {
      const res = await triggerInternshipCertificateIssue({
        internUid: correctionTarget.internUid,
        department: corrDept.trim() || correctionTarget.departmentSnapshot,
        startDate: corrStart || correctionTarget.startDateSnapshot,
        endDate: corrEnd || correctionTarget.endDateSnapshot,
        mode: "correction",
        targetCertificateId: correctionTarget.certificateId,
        correctionReason: correctionReason.trim(),
      });
      toast.success(
        `Replaced ${correctionTarget.certificateId} cleanly with ${res.record.certificateId}`,
      );
      setCorrectionTarget(null);
      setCorrectionReason("");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Correction failed.");
    } finally {
      setSubmittingCorrection(false);
    }
  };

  const handleRevokeRestore = async (
    cert: InternshipCertificateRecord,
    action: "revoke" | "restore",
  ) => {
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const res = await fetch(
        `/api/vivexa/internship-certificates/${encodeURIComponent(cert.certificateId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action,
            reason:
              action === "revoke"
                ? "Revoked by administrator"
                : "Restored by administrator",
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Status update failed.");
      toast.success(
        action === "revoke"
          ? `${cert.certificateId} revoked`
          : `${cert.certificateId} restored`,
      );
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    setDeletingCert(true);
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const res = await fetch(
        `/api/vivexa/internship-certificates/${encodeURIComponent(deleteTarget.certificateId)}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            reason: deleteReason.trim() || undefined,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete certificate.");
      toast.success(
        `Deleted ${deleteTarget.certificateId}. Public verification is now invalidated.`,
      );
      if (inspectTarget?.certificateId === deleteTarget.certificateId) {
        setInspectTarget(null);
      }
      setDeleteTarget(null);
      setDeleteReason("");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingCert(false);
    }
  };

  const statusBadge = (status: InternshipCertificateRecord["status"]) => {
    if (status === "valid") {
      return (
        <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200">
          Valid Original
        </Badge>
      );
    }
    if (status === "superseded") {
      return (
        <Badge className="bg-amber-50 text-amber-800 border border-amber-200">
          Superseded
        </Badge>
      );
    }
    if (status === "deleted") {
      return <Badge variant="destructive">Deleted</Badge>;
    }
    return <Badge variant="destructive">Revoked</Badge>;
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700/10 text-teal-700">
                <Award className="h-5 w-5" />
              </div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
                Internship Completion Letters
              </h1>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Permanent immutable archive of issued A4 letterhead internship certificates, QR verification IDs, and re-download history.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canWrite ? (
              <Button variant="outline" asChild>
                <Link href="/employees/internship-letters/template">
                  <PenLine className="mr-2 h-4 w-4" />
                  Customize Template
                </Link>
              </Button>
            ) : null}
            <Button
              variant="outline"
              size="icon"
              onClick={loadData}
              disabled={loading}
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            {canWrite ? (
              <Button onClick={() => setIssueOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Issue Letter
              </Button>
            ) : null}
          </div>
        </div>

        {errorMsg ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            {errorMsg}
          </div>
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search certificate ID, intern name, or department..."
              className="pl-9"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[170px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Certificates</SelectItem>
              <SelectItem value="valid">Valid</SelectItem>
              <SelectItem value="superseded">Superseded</SelectItem>
              <SelectItem value="revoked">Revoked</SelectItem>
              <SelectItem value="deleted">Deleted</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-5 py-3.5">Certificate ID</th>
                    <th className="px-5 py-3.5">Intern Name</th>
                    <th className="px-5 py-3.5">Department / Tenure</th>
                    <th className="px-5 py-3.5">Issue Date</th>
                    <th className="px-5 py-3.5">Status</th>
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
                        No internship letters issued yet. Mark an intern as{" "}
                        <strong>Internship Completed</strong> or click{" "}
                        <strong>Issue Letter</strong>.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((cert) => (
                      <tr key={cert.certificateId} className="hover:bg-muted/20">
                        <td className="px-5 py-4 font-mono font-semibold text-foreground">
                          {cert.certificateId}
                          {cert.replacedCertificateId ? (
                            <p className="mt-0.5 text-[10px] font-sans text-muted-foreground">
                              Replaces {cert.replacedCertificateId}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-foreground">
                            {cert.internNameSnapshot}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {cert.designationSnapshot} · ID {cert.internUid}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-xs">
                          <p className="font-medium text-foreground">
                            {cert.departmentSnapshot}
                          </p>
                          <p className="text-muted-foreground">
                            {formatReadableDate(cert.startDateSnapshot)} –{" "}
                            {formatReadableDate(cert.endDateSnapshot)}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-xs text-muted-foreground">
                          {formatReadableDate(cert.issueDate)}
                        </td>
                        <td className="px-5 py-4">
                          {statusBadge(cert.status)}
                          {cert.replacedByCertificateId ? (
                            <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                              -&gt; {cert.replacedByCertificateId}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            {cert.status !== "deleted" ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDownload(cert, "download")}
                                title="Download Exact Original Letter"
                              >
                                <Download className="mr-1.5 h-3.5 w-3.5" />
                                Download
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setInspectTarget(cert)}
                                title="View Deletion Audit Details"
                              >
                                <Eye className="mr-1.5 h-3.5 w-3.5" />
                                Audit Log
                              </Button>
                            )}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-56">
                                {cert.status !== "deleted" ? (
                                  <DropdownMenuItem
                                    onClick={() => handleDownload(cert, "reissue")}
                                  >
                                    <RotateCcw className="mr-2 h-4 w-4" />
                                    Reissue / Download Again
                                  </DropdownMenuItem>
                                ) : null}
                                <DropdownMenuItem
                                  onClick={() => setInspectTarget(cert)}
                                >
                                  <Eye className="mr-2 h-4 w-4" />
                                  View Verification Details
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <Link
                                    href={`/verify/${cert.certificateId}`}
                                    target="_blank"
                                  >
                                    <ExternalLink className="mr-2 h-4 w-4" />
                                    Open Public Verify URL
                                  </Link>
                                </DropdownMenuItem>
                                {canWrite ? (
                                  <DropdownMenuItem asChild>
                                    <Link
                                      href={`/employees/${cert.internUid}/edit`}
                                    >
                                      <PenLine className="mr-2 h-4 w-4" />
                                      Edit Intern
                                    </Link>
                                  </DropdownMenuItem>
                                ) : null}
                                {canCorrect && cert.status === "valid" ? (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setCorrectionTarget(cert);
                                        setCorrDept(cert.departmentSnapshot);
                                        setCorrStart(cert.startDateSnapshot);
                                        setCorrEnd(cert.endDateSnapshot);
                                        setCorrectionReason("");
                                      }}
                                    >
                                      <FileText className="mr-2 h-4 w-4 text-amber-600" />
                                      Correction / Replacement
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="text-destructive focus:text-destructive"
                                      onClick={() =>
                                        handleRevokeRestore(cert, "revoke")
                                      }
                                    >
                                      <ShieldAlert className="mr-2 h-4 w-4" />
                                      Revoke Certificate
                                    </DropdownMenuItem>
                                  </>
                                ) : null}
                                {canCorrect && cert.status === "revoked" ? (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      handleRevokeRestore(cert, "restore")
                                    }
                                  >
                                    <RotateCcw className="mr-2 h-4 w-4 text-emerald-600" />
                                    Restore Certificate
                                  </DropdownMenuItem>
                                ) : null}
                                {canDelete && cert.status !== "deleted" ? (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      className="text-destructive focus:text-destructive"
                                      onClick={() => {
                                        setDeleteTarget(cert);
                                        setDeleteReason("");
                                      }}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Delete Certificate
                                    </DropdownMenuItem>
                                  </>
                                ) : null}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Issue New Letter Modal */}
        <IssueInternshipLetterDialog
          open={issueOpen}
          onOpenChange={setIssueOpen}
          interns={interns}
          onIssued={() => loadData()}
        />

        {/* View Verification & Audit History Modal */}
        {inspectTarget ? (
          <Dialog
            open
            onOpenChange={(open) => !open && setInspectTarget(null)}
          >
            <DialogContent className="max-w-xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 font-mono">
                  {inspectTarget.certificateId}
                  {statusBadge(inspectTarget.status)}
                </DialogTitle>
                <DialogDescription>
                  Immutable snapshot frozen at issuance (Template v
                  {inspectTarget.templateVersion}). Re-downloading always reproduces this exact original record.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/30 p-3.5">
                  <div>
                    <p className="text-xs text-muted-foreground">Intern Name</p>
                    <p className="font-semibold">{inspectTarget.internNameSnapshot}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Department</p>
                    <p className="font-medium">{inspectTarget.departmentSnapshot}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Internship Period</p>
                    <p className="font-medium">
                      {formatReadableDate(inspectTarget.startDateSnapshot)} –{" "}
                      {formatReadableDate(inspectTarget.endDateSnapshot)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Issue Date</p>
                    <p className="font-medium">
                      {formatReadableDate(inspectTarget.issueDate)}
                    </p>
                  </div>
                  {inspectTarget.shiftSnapshot ||
                  inspectTarget.variablesSnapshot?.shift ? (
                    <div>
                      <p className="text-xs text-muted-foreground">Internship Shift</p>
                      <p className="font-medium">
                        {inspectTarget.shiftSnapshot ||
                          inspectTarget.variablesSnapshot?.shift}
                      </p>
                    </div>
                  ) : null}
                  {inspectTarget.templateNameSnapshot ? (
                    <div>
                      <p className="text-xs text-muted-foreground">Template Used</p>
                      <p className="font-medium">
                        {inspectTarget.templateNameSnapshot} (v
                        {inspectTarget.templateVersion})
                      </p>
                    </div>
                  ) : null}
                </div>

                {inspectTarget.status === "deleted" ? (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                    <p className="font-semibold">
                      Deleted by {inspectTarget.deletedBy?.email || "Administrator"}
                      {inspectTarget.deletedAt
                        ? ` on ${new Date(inspectTarget.deletedAt).toLocaleString("en-GB")}`
                        : ""}
                    </p>
                    {inspectTarget.deletionReason ? (
                      <p className="mt-1">Reason: {inspectTarget.deletionReason}</p>
                    ) : null}
                  </div>
                ) : null}

                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <History className="h-3.5 w-3.5" />
                    Issuance &amp; Download Audit Log (
                    {inspectTarget.reissueHistory?.length || 0})
                  </p>
                  <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-border p-2.5 text-xs">
                    {(inspectTarget.reissueHistory || []).map((entry, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-2 border-b border-border/50 pb-1.5 last:border-0 last:pb-0"
                      >
                        <div>
                          <span className="font-semibold capitalize">
                            {entry.action}
                          </span>{" "}
                          by <span className="text-muted-foreground">{entry.byEmail}</span>
                          {entry.note ? (
                            <p className="text-muted-foreground">{entry.note}</p>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-muted-foreground">
                          {new Date(entry.at).toLocaleString("en-GB")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <DialogFooter className="justify-between">
                <Button variant="outline" asChild>
                  <Link
                    href={`/verify/${inspectTarget.certificateId}`}
                    target="_blank"
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Open Public Page
                  </Link>
                </Button>
                {inspectTarget.status !== "deleted" ? (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => handleDownload(inspectTarget, "reissue")}
                    >
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Reissue / Download Again
                    </Button>
                    <Button
                      onClick={() => handleDownload(inspectTarget, "download")}
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Download Original
                    </Button>
                  </div>
                ) : null}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}

        {/* Explicit Correction Replacement Modal */}
        {correctionTarget ? (
          <Dialog
            open
            onOpenChange={(open) => !open && setCorrectionTarget(null)}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Issue Corrected Replacement Letter</DialogTitle>
                <DialogDescription>
                  Original certificate{" "}
                  <strong className="font-mono">
                    {correctionTarget.certificateId}
                  </strong>{" "}
                  will be marked as <strong>Superseded</strong> for audit history while a new verified certificate ID is issued.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleCorrectionSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Reason for Correction *</Label>
                  <Input
                    value={correctionReason}
                    onChange={(e) => setCorrectionReason(e.target.value)}
                    placeholder="e.g. Updated internship end date or spelling fix"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Updated Department</Label>
                  <Input
                    value={corrDept}
                    onChange={(e) => setCorrDept(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Start Date</Label>
                    <Input
                      type="date"
                      value={corrStart}
                      onChange={(e) => setCorrStart(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>End Date</Label>
                    <Input
                      type="date"
                      value={corrEnd}
                      onChange={(e) => setCorrEnd(e.target.value)}
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCorrectionTarget(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submittingCorrection}>
                    {submittingCorrection
                      ? "Issuing Replacement..."
                      : "Confirm & Issue New Certificate"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        ) : null}

        {/* Soft Delete Certificate Confirmation Modal */}
        {deleteTarget ? (
          <Dialog
            open
            onOpenChange={(open) => {
              if (!open && !deletingCert) {
                setDeleteTarget(null);
                setDeleteReason("");
              }
            }}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-destructive">
                  <Trash2 className="h-5 w-5" />
                  Delete Internship Certificate?
                </DialogTitle>
                <DialogDescription>
                  You are about to delete certificate{" "}
                  <strong className="font-mono text-foreground">
                    {deleteTarget.certificateId}
                  </strong>{" "}
                  issued to <strong>{deleteTarget.internNameSnapshot}</strong>.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleConfirmDelete} className="space-y-4">
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-xs text-destructive space-y-1.5">
                  <p className="font-semibold">
                    Certificate ID:{" "}
                    <span className="font-mono">{deleteTarget.certificateId}</span>
                  </p>
                  <p>
                    • Public QR verification will immediately show{" "}
                    <strong>&quot;This certificate is no longer valid.&quot;</strong>
                  </p>
                  <p>• PDF downloads will be permanently disabled.</p>
                  <p>
                    • This Certificate ID cannot be reused for another certificate; audit history will remain preserved.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="delete-cert-reason">
                    Reason for Deletion (optional)
                  </Label>
                  <Input
                    id="delete-cert-reason"
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    placeholder="e.g. Issued by mistake or duplicate entry"
                    disabled={deletingCert}
                  />
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDeleteTarget(null);
                      setDeleteReason("");
                    }}
                    disabled={deletingCert}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="destructive"
                    disabled={deletingCert}
                  >
                    {deletingCert ? "Deleting..." : "Confirm Delete Certificate"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        ) : null}
      </div>
    </PageTransition>
  );
}
