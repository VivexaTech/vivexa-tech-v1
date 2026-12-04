"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import {
  checkInternshipCertificateIdAvailability,
  fetchInternshipTemplates,
  fetchOfficialDefaultLetterheadBytes,
  triggerInternshipCertificateIssue,
} from "@/lib/internship-letter-client";
import {
  computeInternshipDurationLabel,
  DEFAULT_INTERNSHIP_LETTER_TEMPLATE,
  formatReadableDate,
} from "@/lib/internship-letter-defaults";
import { TemplateThumbnailPreview } from "@/components/employees/template-thumbnail-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import type {
  InternshipCertificateRecord,
  InternshipLetterTemplate,
} from "@/types/internship-certificate";

type AvailabilityState = {
  checkedId: string;
  available: boolean;
  message?: string;
} | null;

type IssueInternshipLetterDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  interns?: Employee[];
  fixedIntern?: Employee | null;
  onIssued?: (result: {
    record: InternshipCertificateRecord;
    alreadyIssued: boolean;
    usedLetterhead: boolean;
  }) => void | Promise<void>;
};

export function IssueInternshipLetterDialog({
  open,
  onOpenChange,
  interns = [],
  fixedIntern = null,
  onIssued,
}: IssueInternshipLetterDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <IssueInternshipLetterDialogBody
          key={fixedIntern?.employeeId || "select"}
          onOpenChange={onOpenChange}
          interns={interns}
          fixedIntern={fixedIntern}
          onIssued={onIssued}
        />
      ) : null}
    </Dialog>
  );
}

function IssueInternshipLetterDialogBody({
  onOpenChange,
  interns,
  fixedIntern,
  onIssued,
}: Omit<IssueInternshipLetterDialogProps, "open">) {
  const todayYmd = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [selectedInternUid, setSelectedInternUid] = useState(
    fixedIntern?.employeeId ?? "",
  );
  const [department, setDepartment] = useState(
    fixedIntern?.department || fixedIntern?.designation || "",
  );
  const [startDate, setStartDate] = useState(
    fixedIntern
      ? fixedIntern.internshipStartDate?.slice(0, 10) ||
          fixedIntern.joinedDate.slice(0, 10)
      : "",
  );
  const [endDate, setEndDate] = useState(
    fixedIntern
      ? fixedIntern.internshipEndDate?.slice(0, 10) || todayYmd
      : "",
  );
  const [step, setStep] = useState<"confirm" | "customize">("confirm");

  // Multi-template selection state
  const [templates, setTemplates] = useState<InternshipLetterTemplate[]>([
    { ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE, isDefault: true },
  ]);
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    DEFAULT_INTERNSHIP_LETTER_TEMPLATE.id,
  );
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [officialLetterheadBytes, setOfficialLetterheadBytes] =
    useState<Uint8Array | null>(null);

  const [issueDate, setIssueDate] = useState(todayYmd);
  const [customCertificateId, setCustomCertificateId] = useState("");
  const [idEditedByUser, setIdEditedByUser] = useState(false);
  const [checkingId, setCheckingId] = useState(false);
  const [availability, setAvailability] = useState<AvailabilityState>(null);
  const [issuing, setIssuing] = useState(false);

  const checkSeqRef = useRef(0);
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [tplResult, lhBytes] = await Promise.all([
          fetchInternshipTemplates().catch(() => null),
          fetchOfficialDefaultLetterheadBytes(),
        ]);
        if (!active) return;
        setOfficialLetterheadBytes(lhBytes);
        if (tplResult && tplResult.templates.length > 0) {
          setTemplates(tplResult.templates);
          setSelectedTemplateId(tplResult.defaultTemplateId);
        }
      } finally {
        if (active) setLoadingTemplates(false);
      }
    })();

    return () => {
      active = false;
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const selectedIntern = useMemo(() => {
    if (fixedIntern) return fixedIntern;
    return interns?.find((i) => i.employeeId === selectedInternUid) ?? null;
  }, [fixedIntern, interns, selectedInternUid]);

  const selectedTemplate = useMemo(() => {
    return (
      templates.find((t) => t.id === selectedTemplateId) ||
      templates.find((t) => t.isDefault) ||
      templates[0] ||
      DEFAULT_INTERNSHIP_LETTER_TEMPLATE
    );
  }, [templates, selectedTemplateId]);

  const previewVariables = useMemo(() => {
    const sDate = startDate || selectedIntern?.joinedDate?.slice(0, 10) || "2026-01-01";
    const eDate = endDate || todayYmd;
    return {
      intern_name: selectedIntern?.name || "Intern Name",
      department: department || selectedIntern?.department || "Engineering",
      designation: selectedIntern?.designation || "Intern",
      shift: selectedIntern?.internshipShift || "Day Shift",
      start_date: formatReadableDate(sDate),
      end_date: formatReadableDate(eDate),
      issue_date: formatReadableDate(issueDate),
      certificate_id: customCertificateId.trim() || "VTX-INT-2026-001",
      employee_id: selectedIntern?.employeeId || "12708",
      duration: computeInternshipDurationLabel(sDate, eDate),
    };
  }, [selectedIntern, department, startDate, endDate, issueDate, customCertificateId, todayYmd]);

  const syncFromIntern = (intern: Employee | null) => {
    if (!intern) {
      setDepartment("");
      setStartDate("");
      setEndDate("");
      return;
    }
    setDepartment(intern.department || intern.designation || "");
    setStartDate(
      intern.internshipStartDate?.slice(0, 10) ||
        intern.joinedDate.slice(0, 10),
    );
    setEndDate(intern.internshipEndDate?.slice(0, 10) || todayYmd);
  };

  const loadSuggestedId = async (targetDate: string) => {
    const reqId = ++checkSeqRef.current;
    setCheckingId(true);
    setAvailability(null);
    try {
      const res = await checkInternshipCertificateIdAvailability({
        issueDate: targetDate,
      });
      if (reqId !== checkSeqRef.current) return;
      setCustomCertificateId(res.suggestedCertificateId);
      setAvailability({
        checkedId: res.suggestedCertificateId,
        available: true,
      });
    } catch (err) {
      if (reqId !== checkSeqRef.current) return;
      setAvailability({
        checkedId: "",
        available: false,
        message:
          err instanceof Error
            ? err.message
            : "Unable to pre-fill next sequential ID.",
      });
    } finally {
      if (reqId === checkSeqRef.current) setCheckingId(false);
    }
  };

  const scheduleAvailabilityCheck = (rawId: string, targetDate: string) => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const trimmed = rawId.trim().toUpperCase();
    if (!trimmed) {
      checkSeqRef.current += 1;
      setCheckingId(false);
      setAvailability({
        checkedId: "",
        available: false,
        message: "Certificate ID cannot be empty.",
      });
      return;
    }

    const reqId = ++checkSeqRef.current;
    setCheckingId(true);
    setAvailability(null);
    debounceTimerRef.current = window.setTimeout(async () => {
      try {
        const res = await checkInternshipCertificateIdAvailability({
          issueDate: targetDate,
          certificateId: trimmed,
        });
        if (reqId !== checkSeqRef.current) return;
        setAvailability({
          checkedId: res.normalizedCertificateId || trimmed,
          available: res.available,
          message: res.error,
        });
      } catch (err) {
        if (reqId !== checkSeqRef.current) return;
        setAvailability({
          checkedId: trimmed,
          available: false,
          message:
            err instanceof Error
              ? err.message
              : "Failed to verify Certificate ID availability.",
        });
      } finally {
        if (reqId === checkSeqRef.current) setCheckingId(false);
      }
    }, 280);
  };

  const enterCustomizeStep = () => {
    const targetUid = fixedIntern?.employeeId || selectedInternUid;
    if (!targetUid) {
      toast.error("Select an intern first.");
      return;
    }
    const defaultDate = new Date().toISOString().slice(0, 10);
    setIssueDate(defaultDate);
    setIdEditedByUser(false);
    setStep("customize");
    void loadSuggestedId(defaultDate);
  };

  const handleIssueWithDefaults = async () => {
    const targetUid = fixedIntern?.employeeId || selectedInternUid;
    if (!targetUid) {
      toast.error("Select an intern first.");
      return;
    }
    setIssuing(true);
    try {
      const res = await triggerInternshipCertificateIssue({
        internUid: targetUid,
        templateId: selectedTemplate.id,
        department: department.trim() || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      toast.success(
        res.alreadyIssued
          ? `Preserved existing active certificate ${res.record.certificateId}`
          : `Issued certificate ${res.record.certificateId}`,
      );
      onOpenChange(false);
      await onIssued?.(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Issuance failed.");
    } finally {
      setIssuing(false);
    }
  };

  const handleIssueCustomized = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUid = fixedIntern?.employeeId || selectedInternUid;
    if (!targetUid) {
      toast.error("Select an intern first.");
      return;
    }
    const cleanCustomId = customCertificateId.trim().toUpperCase();
    if (!cleanCustomId) {
      setAvailability({
        checkedId: "",
        available: false,
        message: "Certificate ID cannot be empty.",
      });
      return;
    }

    setIssuing(true);
    try {
      const check = await checkInternshipCertificateIdAvailability({
        issueDate,
        certificateId: cleanCustomId,
      });
      if (!check.available) {
        setAvailability({
          checkedId: check.normalizedCertificateId || cleanCustomId,
          available: false,
          message:
            check.error ||
            "This Certificate ID is already in use. Please choose another ID.",
        });
        return;
      }

      const res = await triggerInternshipCertificateIssue({
        internUid: targetUid,
        templateId: selectedTemplate.id,
        department: department.trim() || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        issueDate,
        customCertificateId: check.normalizedCertificateId || cleanCustomId,
      });
      toast.success(
        res.alreadyIssued
          ? `Preserved existing active certificate ${res.record.certificateId}`
          : `Issued certificate ${res.record.certificateId}`,
      );
      onOpenChange(false);
      await onIssued?.(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Issuance failed.";
      if (msg.toLowerCase().includes("already in use")) {
        setAvailability({
          checkedId: cleanCustomId,
          available: false,
          message: msg,
        });
      }
      toast.error(msg);
    } finally {
      setIssuing(false);
    }
  };

  return (
    <DialogContent
      className={
        step === "confirm"
          ? "sm:max-w-3xl max-h-[90vh] overflow-y-auto"
          : "sm:max-w-lg"
      }
    >
      <DialogHeader>
        <DialogTitle>Issue Internship Completion Letter</DialogTitle>
        <DialogDescription>
          Select a saved certificate template and verify details. The selected template configuration and letterhead are permanently frozen on issuance.
        </DialogDescription>
      </DialogHeader>

      {step === "confirm" ? (
        <div className="space-y-4">
          {fixedIntern ? (
            <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm">
              <p className="font-semibold text-foreground">
                {fixedIntern.name}{" "}
                <span className="font-mono text-xs text-muted-foreground">
                  ({fixedIntern.employeeId})
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                {fixedIntern.designation}
                {fixedIntern.internshipShift
                  ? ` · ${fixedIntern.internshipShift}`
                  : ""}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <Label>Select Intern *</Label>
              <Select
                value={selectedInternUid}
                onValueChange={(uid) => {
                  setSelectedInternUid(uid);
                  const found =
                    interns?.find((i) => i.employeeId === uid) ?? null;
                  syncFromIntern(found);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose intern..." />
                </SelectTrigger>
                <SelectContent>
                  {(interns || []).map((intern) => (
                    <SelectItem
                      key={intern.employeeId}
                      value={intern.employeeId}
                    >
                      {intern.name} ({intern.employeeId})
                      {intern.internshipShift
                        ? ` · ${intern.internshipShift}`
                        : ""}{" "}
                      — {intern.status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Software Engineering"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Start Date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>End Date</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {/* Step: Certificate Template Selection with Miniature Live Previews */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <Label>Select Certificate Template *</Label>
              {loadingTemplates ? (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading templates...
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {templates.length} available
                </span>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {templates.map((tpl) => {
                const isSelected = selectedTemplate.id === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    className={`flex flex-col justify-between rounded-xl border p-2.5 transition-all ${
                      isSelected
                        ? "border-teal-700 bg-teal-50/50 ring-2 ring-teal-700/20"
                        : "border-border bg-card hover:border-muted-foreground/40"
                    }`}
                  >
                    <div className="space-y-2">
                      <TemplateThumbnailPreview
                        template={tpl}
                        officialLetterheadBytes={officialLetterheadBytes}
                        variables={previewVariables}
                      />
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <p className="text-xs font-semibold leading-snug text-foreground line-clamp-2">
                            {tpl.name}
                          </p>
                          {tpl.isDefault ? (
                            <Badge className="shrink-0 h-4 px-1.5 text-[10px] bg-emerald-100 text-emerald-800 border-0">
                              Default
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          v{tpl.version}
                          {tpl.letterheadPdfBase64 || tpl.letterheadUrl
                            ? " · Custom Letterhead"
                            : " · Official Letterhead"}
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant={isSelected ? "default" : "outline"}
                      className="mt-2.5 h-7 w-full text-xs"
                      onClick={() => setSelectedTemplateId(tpl.id)}
                    >
                      {isSelected ? "Selected" : "Select"}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          {selectedIntern?.latestInternshipCertificateId ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
              Note: This intern already has active certificate{" "}
              <strong className="font-mono">
                {selectedIntern.latestInternshipCertificateId}
              </strong>
              . Continuing will preserve and return that existing certificate.
            </div>
          ) : null}

          <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 space-y-1.5">
            <p className="text-sm font-semibold text-teal-950">
              Do you want to change the default Issue Date or Certificate ID?
            </p>
            <p className="text-xs text-teal-900">
              Selected template: <strong>{selectedTemplate.name}</strong>. Default settings assign today&apos;s date ({todayYmd}) and the next sequential Certificate ID automatically.
            </p>
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={issuing}
            >
              Cancel
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={enterCustomizeStep}
                disabled={issuing}
              >
                <SlidersHorizontal className="mr-2 h-4 w-4" />
                Yes, Customize
              </Button>
              <Button
                type="button"
                onClick={handleIssueWithDefaults}
                disabled={issuing}
              >
                {issuing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                {issuing ? "Issuing..." : "No, Continue with Defaults"}
              </Button>
            </div>
          </DialogFooter>
        </div>
      ) : (
        <form onSubmit={handleIssueCustomized} className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-xs">
            <div>
              <p className="font-semibold text-foreground">
                {selectedIntern?.name} ({selectedIntern?.employeeId})
              </p>
              <p className="text-muted-foreground">
                {department || selectedIntern?.designation || "Intern"} · Template:{" "}
                <strong className="text-foreground">{selectedTemplate.name}</strong>
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setStep("confirm")}
              disabled={issuing}
              className="h-7 px-2 text-xs"
            >
              <ArrowLeft className="mr-1 h-3.5 w-3.5" />
              Back
            </Button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="custom-issue-date" className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              Issue Date *
            </Label>
            <Input
              id="custom-issue-date"
              type="date"
              value={issueDate}
              onChange={(e) => {
                const nextDate = e.target.value;
                setIssueDate(nextDate);
                if (/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
                  if (!idEditedByUser) {
                    void loadSuggestedId(nextDate);
                  } else {
                    scheduleAvailabilityCheck(customCertificateId, nextDate);
                  }
                }
              }}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="custom-cert-id">Certificate ID *</Label>
            <Input
              id="custom-cert-id"
              value={customCertificateId}
              onChange={(e) => {
                const nextId = e.target.value.toUpperCase();
                setIdEditedByUser(true);
                setCustomCertificateId(nextId);
                scheduleAvailabilityCheck(nextId, issueDate);
              }}
              placeholder="VTX-INT-2026-001"
              className="font-mono"
              required
            />

            {checkingId ? (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Checking Certificate ID availability...
              </p>
            ) : availability ? (
              availability.available ? (
                <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Certificate ID {availability.checkedId} is available.
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {availability.message ||
                    "This Certificate ID is already in use. Please choose another ID."}
                </p>
              )
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={issuing}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                issuing ||
                checkingId ||
                !customCertificateId.trim() ||
                availability?.available === false
              }
            >
              {issuing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              {issuing ? "Issuing..." : "Generate Letter"}
            </Button>
          </DialogFooter>
        </form>
      )}
    </DialogContent>
  );
}
