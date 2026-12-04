"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileUp,
  FileWarning,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageTransition } from "@/components/layout/page-transition";
import { PdfCanvasPreview } from "@/components/employees/pdf-canvas-preview";
import { useAuth } from "@/contexts/auth-context";
import { getAnyFirebaseIdToken } from "@/lib/unified-session-client";
import {
  DEFAULT_INTERNSHIP_LETTER_TEMPLATE,
  renderInternshipTemplateVariables,
  TEMPLATE_VARIABLES,
} from "@/lib/internship-letter-defaults";
import {
  decodeBase64PdfBytes,
  fetchOfficialDefaultLetterheadBytes,
  resolveClientTemplateLetterheadBytes,
} from "@/lib/internship-letter-client";
import { generateInternshipLetterPdfBytes } from "@/lib/internship-letter-pdf";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  INTERNSHIP_SHIFTS,
  type InternshipShift,
} from "@/types/employee";
import type {
  InternshipLetterTemplate,
  PdfFontFamily,
  PdfFontStyle,
  PdfFontWeight,
  PdfTextAlign,
  PdfTextStyleConfig,
} from "@/types/internship-certificate";

const PREVIEW_VARIABLES: Record<string, string> = {
  intern_name: "Aarav Sharma",
  department: "Software Engineering",
  designation: "Full Stack Engineering Intern",
  shift: "Day Shift",
  start_date: "01 Jan 2026",
  end_date: "30 Jun 2026",
  issue_date: "02 Jul 2026",
  certificate_id: "VTX-INT-2026-001",
  employee_id: "12708",
  duration: "6 Months",
};

export default function InternshipTemplateEditorPage() {
  const { isSuperAdmin, adminUser, can, user, loading: authLoading } = useAuth();
  const canEditTemplate =
    isSuperAdmin ||
    Boolean(adminUser?.capabilities?.canManageSettings) ||
    can("employees", "full");
  const [previewShift, setPreviewShift] = useState<InternshipShift>("Day Shift");
  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const previewVariables = useMemo(
    () => ({ ...PREVIEW_VARIABLES, shift: previewShift }),
    [previewShift],
  );

  const [templates, setTemplates] = useState<InternshipLetterTemplate[]>([
    DEFAULT_INTERNSHIP_LETTER_TEMPLATE,
  ]);
  const [template, setTemplate] = useState<InternshipLetterTemplate>(
    DEFAULT_INTERNSHIP_LETTER_TEMPLATE,
  );
  const [officialLetterheadBytes, setOfficialLetterheadBytes] =
    useState<Uint8Array | null>(null);
  const [letterheadExists, setLetterheadExists] = useState(false);
  const [letterheadBytes, setLetterheadBytes] = useState<Uint8Array | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLetterhead, setUploadingLetterhead] = useState(false);
  const [renderingPdf, setRenderingPdf] = useState(false);
  const [previewPdfBytes, setPreviewPdfBytes] = useState<Uint8Array | null>(null);

  const letterheadInputRef = useRef<HTMLInputElement>(null);
  const [templateModal, setTemplateModal] = useState<{
    mode: "create" | "duplicate";
    sourceId?: string;
    name: string;
    setAsDefault: boolean;
  } | null>(null);
  const [submittingModal, setSubmittingModal] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingTemplate, setDeletingTemplate] = useState(false);

  const applyActiveTemplate = useCallback(
    async (
      nextTpl: InternshipLetterTemplate,
      fallbackOfficialBytes?: Uint8Array | null,
    ) => {
      setTemplate(nextTpl);
      const baseOfficial = fallbackOfficialBytes ?? officialLetterheadBytes;
      const resolvedBytes = await resolveClientTemplateLetterheadBytes(
        nextTpl,
        baseOfficial,
      );
      setLetterheadBytes(resolvedBytes);
      setLetterheadExists(Boolean(resolvedBytes && resolvedBytes.byteLength > 0));
    },
    [officialLetterheadBytes],
  );

  const loadLetterheadFile = useCallback(async () => {
    const official = await fetchOfficialDefaultLetterheadBytes();
    setOfficialLetterheadBytes(official);
    if (!template.letterheadPdfBase64 && !template.letterheadUrl) {
      setLetterheadBytes(official);
      setLetterheadExists(Boolean(official));
    }
    return Boolean(official);
  }, [template.letterheadPdfBase64, template.letterheadUrl]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    (async () => {
      try {
        const official = await fetchOfficialDefaultLetterheadBytes();
        if (!active) return;
        setOfficialLetterheadBytes(official);

        const token = await getAnyFirebaseIdToken();
        if (!token) {
          setLetterheadBytes(official);
          setLetterheadExists(Boolean(official));
          return;
        }

        const res = await fetch("/api/vivexa/internship-templates", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (!active) return;

        const loadedList: InternshipLetterTemplate[] =
          Array.isArray(data.templates) && data.templates.length > 0
            ? data.templates
            : data.template
              ? [data.template]
              : [DEFAULT_INTERNSHIP_LETTER_TEMPLATE];
        setTemplates(loadedList);

        const initialActive =
          loadedList.find((t) => t.isDefault) ||
          data.template ||
          loadedList[0] ||
          DEFAULT_INTERNSHIP_LETTER_TEMPLATE;
        await applyActiveTemplate(initialActive, official);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // Initial hydration only when auth finishes resolving for user
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.uid]);

  const handleDownloadPreviewPdf = () => {
    if (!previewPdfBytes || previewPdfBytes.byteLength === 0) {
      toast.error("Preview PDF is still generating.");
      return;
    }
    const blob = new Blob([new Uint8Array(previewPdfBytes)], {
      type: "application/pdf",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${PREVIEW_VARIABLES.certificate_id}-preview.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const renderLivePdfPreview = useCallback(
    async (tpl: InternshipLetterTemplate) => {
      setRenderingPdf(true);
      try {
        const renderedTitle = renderInternshipTemplateVariables(
          tpl.titleText,
          previewVariables,
        );
        const renderedBody = renderInternshipTemplateVariables(
          tpl.bodyTemplate,
          previewVariables,
        );
        const { pdfBytes } = await generateInternshipLetterPdfBytes({
          template: tpl,
          renderedTitle,
          renderedBody,
          variables: previewVariables,
          verificationUrl: `${typeof window !== "undefined" ? window.location.origin : "https://admin.vivexatech.in"}/verify/VTX-INT-2026-001`,
          letterheadPdfBytes: letterheadBytes,
        });

        setPreviewPdfBytes(new Uint8Array(pdfBytes));
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to render PDF preview.",
        );
      } finally {
        setRenderingPdf(false);
      }
    },
    [letterheadBytes, previewVariables],
  );

  // Live debounced auto-update whenever template settings change
  useEffect(() => {
    if (loading) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) {
        void renderLivePdfPreview(template);
      }
    }, 220);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [loading, letterheadBytes, template, renderLivePdfPreview]);

  const handleSave = async () => {
    if (!canEditTemplate) {
      toast.error("Only authorized Vivexa Tech admins can edit templates.");
      return;
    }
    if (!template.name.trim()) {
      toast.error("Template name is required.");
      return;
    }
    setSaving(true);
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const res = await fetch(
        `/api/vivexa/internship-templates/${encodeURIComponent(template.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(template),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to save template.");
      if (Array.isArray(data.templates)) {
        setTemplates(data.templates);
      }
      await applyActiveTemplate(data.template);
      toast.success(`Saved "${data.template.name}" (v${data.template.version})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save template.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!canEditTemplate) {
      toast.error("Only authorized Vivexa Tech admins can reset templates.");
      return;
    }
    setSaving(true);
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const res = await fetch(
        `/api/vivexa/internship-templates/${encodeURIComponent(template.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ action: "resetDefault" }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to reset template to defaults.");
      }
      if (Array.isArray(data.templates)) {
        setTemplates(data.templates);
      }
      const nextTemplate = data.template || DEFAULT_INTERNSHIP_LETTER_TEMPLATE;
      await applyActiveTemplate(nextTemplate);
      toast.success(
        `Restored default layout on "${nextTemplate.name}" (v${nextTemplate.version}).`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to persist default template reset.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSetAsDefault = async () => {
    if (!canEditTemplate) return;
    setSaving(true);
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const res = await fetch(
        `/api/vivexa/internship-templates/${encodeURIComponent(template.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ action: "setDefault" }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to set default template.");
      if (Array.isArray(data.templates)) {
        setTemplates(data.templates);
      }
      setTemplate((prev) => ({ ...prev, isDefault: true }));
      toast.success(`"${template.name}" is now the Default template.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update default.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateOrDuplicateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateModal) return;
    const trimmed = templateModal.name.trim();
    if (trimmed.length < 2) {
      toast.error("Please enter a template name (at least 2 characters).");
      return;
    }

    setSubmittingModal(true);
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const res = await fetch("/api/vivexa/internship-templates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: trimmed,
          duplicateFromId:
            templateModal.mode === "duplicate"
              ? templateModal.sourceId
              : undefined,
          setAsDefault: templateModal.setAsDefault,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to create template.");
      if (Array.isArray(data.templates)) {
        setTemplates(data.templates);
      }
      await applyActiveTemplate(data.template);
      setTemplateModal(null);
      toast.success(
        templateModal.mode === "duplicate"
          ? `Duplicated template as "${data.template.name}"`
          : `Created template "${data.template.name}"`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Operation failed.");
    } finally {
      setSubmittingModal(false);
    }
  };

  const handleConfirmDeleteTemplate = async () => {
    setDeletingTemplate(true);
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const res = await fetch(
        `/api/vivexa/internship-templates/${encodeURIComponent(template.id)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete template.");
      const remaining: InternshipLetterTemplate[] = Array.isArray(data.templates)
        ? data.templates
        : [DEFAULT_INTERNSHIP_LETTER_TEMPLATE];
      setTemplates(remaining);
      const nextActive =
        remaining.find((t) => t.isDefault) ||
        remaining[0] ||
        DEFAULT_INTERNSHIP_LETTER_TEMPLATE;
      await applyActiveTemplate(nextActive);
      setDeleteModalOpen(false);
      toast.success(`Deleted template "${data.deletedName || template.name}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingTemplate(false);
    }
  };

  const handleUploadTemplateLetterhead = async (file: File) => {
    if (!canEditTemplate) return;
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      toast.error("Please select a valid PDF (.pdf) letterhead file.");
      return;
    }

    setUploadingLetterhead(true);
    try {
      const token = await getAnyFirebaseIdToken();
      if (!token) throw new Error("Authentication required.");
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/vivexa/internship-templates/letterhead", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Letterhead PDF upload failed.");
      }

      const uploadedBytes = data.letterheadPdfBase64
        ? decodeBase64PdfBytes(data.letterheadPdfBase64)
        : new Uint8Array(await file.arrayBuffer());

      setTemplate((prev) => ({
        ...prev,
        letterheadPdfBase64: data.letterheadPdfBase64 || "",
        letterheadUrl: data.letterheadUrl || "",
        letterheadFileName: data.letterheadFileName || file.name,
      }));
      if (uploadedBytes) {
        setLetterheadBytes(uploadedBytes);
        setLetterheadExists(true);
      }
      toast.success(
        `Loaded "${data.letterheadFileName || file.name}" into preview. Click Save Template to persist it.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingLetterhead(false);
    }
  };

  const handleRevertDefaultLetterhead = () => {
    setTemplate((prev) => ({
      ...prev,
      letterheadPdfBase64: "",
      letterheadUrl: "",
      letterheadFileName: "",
    }));
    setLetterheadBytes(officialLetterheadBytes);
    setLetterheadExists(Boolean(officialLetterheadBytes));
    toast.success(
      "Switched this template to the Official Default Letterhead. Click Save Template to save.",
    );
  };

  const insertVariable = (key: string) => {
    const token = `{{${key}}}`;
    const el = bodyTextareaRef.current;
    if (el && typeof el.selectionStart === "number" && typeof el.selectionEnd === "number") {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      setTemplate((prev) => ({
        ...prev,
        bodyTemplate:
          prev.bodyTemplate.slice(0, start) + token + prev.bodyTemplate.slice(end),
      }));
      window.requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + token.length, start + token.length);
      });
      return;
    }

    setTemplate((prev) => ({
      ...prev,
      bodyTemplate: `${prev.bodyTemplate} ${token}`,
    }));
  };

  const updateBox = (
    section:
      | "titleStyle"
      | "mainContent"
      | "issueDate"
      | "certificateIdField"
      | "signatureArea",
    patch: Partial<PdfTextStyleConfig>,
  ) => {
    setTemplate((prev) => ({
      ...prev,
      [section]: { ...prev[section], ...patch },
    }));
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/employees/internship-letters">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
                  Internship Letter Templates
                </h1>
                <Badge variant="outline">v{template.version}</Badge>
                {template.isDefault ? (
                  <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <Star className="mr-1 h-3 w-3 fill-emerald-600 text-emerald-600" />
                    Default
                  </Badge>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                Create and manage independent certificate templates ({template.pageWidthMm} x {template.pageHeightMm} mm A4 Portrait). Editing one template never alters others or previously issued certificates.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEditTemplate ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setTemplateModal({
                      mode: "create",
                      name: "",
                      setAsDefault: false,
                    })
                  }
                  disabled={saving}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create New Template
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setTemplateModal({
                      mode: "duplicate",
                      sourceId: template.id,
                      name: `${template.name} (Copy)`,
                      setAsDefault: false,
                    })
                  }
                  disabled={saving}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Duplicate
                </Button>
                {!template.isDefault ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSetAsDefault}
                    disabled={saving}
                  >
                    <Star className="mr-2 h-4 w-4" />
                    Set as Default
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteModalOpen(true)}
                  disabled={saving}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              </>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={handleResetDefaults}
              disabled={saving || !canEditTemplate}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset to Default
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving || !canEditTemplate}
            >
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Template
            </Button>
          </div>
        </div>

        {/* Saved Templates Selector Bar */}
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-soft">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Saved Templates ({templates.length})
            </span>
            <span className="text-[11px] text-muted-foreground">
              Select a template to edit independently
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {templates.map((item) => {
              const isSelected = item.id === template.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void applyActiveTemplate(item)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                    isSelected
                      ? "border-teal-700 bg-teal-50/70 text-teal-950 shadow-sm ring-1 ring-teal-700/30"
                      : "border-border bg-background text-foreground hover:bg-muted/50"
                  }`}
                >
                  <span className="font-semibold">{item.name}</span>
                  <span className="text-[10px] text-muted-foreground">
                    v{item.version}
                  </span>
                  {item.isDefault ? (
                    <Badge className="h-4 px-1.5 text-[10px] bg-emerald-100 text-emerald-800 border-0">
                      Default
                    </Badge>
                  ) : null}
                  {item.letterheadPdfBase64 || item.letterheadUrl ? (
                    <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                      Custom LH
                    </Badge>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Per-Template Letterhead PDF & Status */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-sm ${
            loading
              ? "border-border bg-muted/40 text-muted-foreground"
              : letterheadExists
                ? "border-emerald-300 bg-emerald-50/70 text-emerald-900"
                : "border-amber-300 bg-amber-50/70 text-amber-900"
          }`}
        >
          <div className="flex items-start gap-3">
            {loading ? (
              <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin" />
            ) : letterheadExists ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            )}
            <div className="text-xs leading-relaxed">
              <p className="font-semibold">
                {loading
                  ? "Loading Template Letterhead PDF..."
                  : template.letterheadPdfBase64 || template.letterheadUrl
                    ? `Custom Letterhead Active: ${template.letterheadFileName || "Custom PDF"}`
                    : letterheadExists
                      ? "Default Official Blank Letterhead Loaded (/letterhead/internship-letterhead.pdf)"
                      : "Blank Official Letterhead PDF Not Uploaded Yet"}
              </p>
              <p className="mt-0.5">
                {loading
                  ? "Loading letterhead bytes for live preview..."
                  : template.letterheadPdfBase64 || template.letterheadUrl
                    ? "This letterhead is saved independently for the currently selected template only."
                    : letterheadExists
                      ? "Upload a custom A4 PDF letterhead specifically for this template, or keep the shared default letterhead."
                      : "Upload a blank A4 Portrait letterhead PDF for this template or place public/letterhead/internship-letterhead.pdf."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={letterheadInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUploadTemplateLetterhead(file);
                e.target.value = "";
              }}
            />
            {canEditTemplate ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 bg-white/80 text-xs"
                disabled={uploadingLetterhead}
                onClick={() => letterheadInputRef.current?.click()}
              >
                {uploadingLetterhead ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileUp className="mr-1.5 h-3.5 w-3.5" />
                )}
                Upload Letterhead PDF
              </Button>
            ) : null}
            {canEditTemplate &&
            (template.letterheadPdfBase64 || template.letterheadUrl) ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 bg-white/80 text-xs"
                onClick={handleRevertDefaultLetterhead}
              >
                Use Default Letterhead
              </Button>
            ) : null}
            {!loading ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 bg-white/80 text-xs"
                onClick={async () => {
                  const ok = await loadLetterheadFile();
                  if (ok) {
                    toast.success("Official letterhead PDF loaded into preview.");
                  } else {
                    toast.error("Letterhead file not found at /letterhead/internship-letterhead.pdf.");
                  }
                }}
              >
                Reload Default Letterhead
              </Button>
            ) : null}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left Controls Column */}
          <div className="space-y-5 lg:col-span-5">
            {/* Template Identity Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Template Name</CardTitle>
                <CardDescription>
                  Give each certificate template a recognizable name for issuance selection.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Input
                  value={template.name}
                  onChange={(e) =>
                    setTemplate((p) => ({ ...p, name: e.target.value }))
                  }
                  disabled={!canEditTemplate}
                  placeholder="e.g. Technical Internship Letter"
                />
              </CardContent>
            </Card>
            {/* Title & Letter Body */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  1. Certificate Title &amp; Editable Body Text
                </CardTitle>
                <CardDescription>
                  Click any variable badge to insert dynamic placeholders. Future template variables automatically render by matching key name.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Heading Text</Label>
                  <Input
                    value={template.titleText}
                    onChange={(e) =>
                      setTemplate((p) => ({ ...p, titleText: e.target.value }))
                    }
                    disabled={!canEditTemplate}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label>Letter Body Content</Label>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      Available Variables
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {TEMPLATE_VARIABLES.map((v) => (
                      <Button
                        key={v.key}
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 font-mono text-[11px]"
                        onClick={() => insertVariable(v.key)}
                        disabled={!canEditTemplate}
                        title={`Insert {{${v.key}}} — example: ${v.example}`}
                      >
                        {`{{${v.key}}}`}
                      </Button>
                    ))}
                  </div>
                  <textarea
                    ref={bodyTextareaRef}
                    rows={8}
                    value={template.bodyTemplate}
                    onChange={(e) =>
                      setTemplate((p) => ({
                        ...p,
                        bodyTemplate: e.target.value,
                      }))
                    }
                    disabled={!canEditTemplate}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 px-3 py-2">
                    <span className="text-xs text-muted-foreground">
                      Preview <code className="font-mono">{"{{shift}}"}</code> sample value:
                    </span>
                    <Select
                      value={previewShift}
                      onValueChange={(val) =>
                        setPreviewShift(val as InternshipShift)
                      }
                    >
                      <SelectTrigger className="h-7 w-[145px] text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {INTERNSHIP_SHIFTS.map((shiftOpt) => (
                          <SelectItem key={shiftOpt} value={shiftOpt}>
                            {shiftOpt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Title Layout & Typography */}
            <StyleBoxControls
              title="2. Heading Position, Typography & Alignment"
              sectionId="titleStyle"
              config={template.titleStyle}
              disabled={!canEditTemplate}
              onChange={(patch) => updateBox("titleStyle", patch)}
            />

            {/* Main Content Layout & Typography */}
            <StyleBoxControls
              title="3. Main Body Box, Typography & Alignment"
              sectionId="mainContent"
              config={template.mainContent}
              showHeight
              disabled={!canEditTemplate}
              onChange={(patch) => updateBox("mainContent", patch)}
            />

            {/* Issue Date & Certificate ID */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  4. Issue Date, Certificate ID &amp; QR Code Placement
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <NumField
                    label="QR X (mm)"
                    value={template.qrCode.x}
                    onChange={(x) =>
                      setTemplate((p) => ({ ...p, qrCode: { ...p.qrCode, x } }))
                    }
                    disabled={!canEditTemplate}
                  />
                  <NumField
                    label="QR Y (mm)"
                    value={template.qrCode.y}
                    onChange={(y) =>
                      setTemplate((p) => ({ ...p, qrCode: { ...p.qrCode, y } }))
                    }
                    disabled={!canEditTemplate}
                  />
                  <NumField
                    label="QR Size (mm)"
                    value={template.qrCode.size}
                    onChange={(size) =>
                      setTemplate((p) => ({
                        ...p,
                        qrCode: { ...p.qrCode, size },
                      }))
                    }
                    disabled={!canEditTemplate}
                  />
                </div>

                <div className="border-t border-border pt-3 space-y-3">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Issue Date Field
                  </Label>
                  <Input
                    value={template.issueDate.template}
                    onChange={(e) =>
                      setTemplate((p) => ({
                        ...p,
                        issueDate: { ...p.issueDate, template: e.target.value },
                      }))
                    }
                    disabled={!canEditTemplate}
                    placeholder="Issue Date: {{issue_date}}"
                  />
                  <TextStyleFieldsGrid
                    sectionId="issueDate"
                    config={template.issueDate}
                    disabled={!canEditTemplate}
                    onChange={(patch) => updateBox("issueDate", patch)}
                  />
                </div>

                <div className="border-t border-border pt-3 space-y-3">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Certificate ID Field
                  </Label>
                  <Input
                    value={template.certificateIdField.template}
                    onChange={(e) =>
                      setTemplate((p) => ({
                        ...p,
                        certificateIdField: {
                          ...p.certificateIdField,
                          template: e.target.value,
                        },
                      }))
                    }
                    disabled={!canEditTemplate}
                    placeholder="Certificate ID: {{certificate_id}}"
                  />
                  <TextStyleFieldsGrid
                    sectionId="certificateIdField"
                    config={template.certificateIdField}
                    disabled={!canEditTemplate}
                    onChange={(patch) => updateBox("certificateIdField", patch)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Signature / Stamp Area */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  5. Signature &amp; Stamp Area
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <TextStyleFieldsGrid
                  sectionId="signatureArea"
                  config={template.signatureArea}
                  disabled={!canEditTemplate}
                  onChange={(patch) => updateBox("signatureArea", patch)}
                />
                <div className="space-y-1.5">
                  <Label>Signature Block Label</Label>
                  <textarea
                    rows={2}
                    value={template.signatureArea.label}
                    onChange={(e) =>
                      setTemplate((p) => ({
                        ...p,
                        signatureArea: {
                          ...p.signatureArea,
                          label: e.target.value,
                        },
                      }))
                    }
                    disabled={!canEditTemplate}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Optional Signature Image HTTPS URL</Label>
                  <Input
                    value={template.signatureArea.signatureImageUrl || ""}
                    onChange={(e) =>
                      setTemplate((p) => ({
                        ...p,
                        signatureArea: {
                          ...p.signatureArea,
                          signatureImageUrl: e.target.value || undefined,
                        },
                      }))
                    }
                    placeholder="https://res.cloudinary.com/.../signature.png"
                    disabled={!canEditTemplate}
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={template.signatureArea.showLine !== false}
                    disabled={!canEditTemplate}
                    onChange={(e) =>
                      setTemplate((p) => ({
                        ...p,
                        signatureArea: {
                          ...p.signatureArea,
                          showLine: e.target.checked,
                        },
                      }))
                    }
                  />
                  Draw signature rule line above signatory label
                </label>
              </CardContent>
            </Card>
          </div>

          {/* Right Live A4 Portrait PDF Preview (Canvas rendered, toolbar-free) */}
          <div className="lg:col-span-7 lg:sticky lg:top-20">
            <PdfCanvasPreview
              pdfBytes={previewPdfBytes}
              rendering={renderingPdf}
              onRefresh={() => void renderLivePdfPreview(template)}
              onDownload={handleDownloadPreviewPdf}
            />
          </div>
        </div>

        {/* Create / Duplicate Template Modal */}
        {templateModal ? (
          <Dialog
            open
            onOpenChange={(open) => {
              if (!open && !submittingModal) setTemplateModal(null);
            }}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {templateModal.mode === "duplicate"
                    ? "Duplicate Certificate Template"
                    : "Create New Certificate Template"}
                </DialogTitle>
                <DialogDescription>
                  {templateModal.mode === "duplicate"
                    ? "Creates a completely independent copy preserving its letterhead, text, fonts, QR, and signature settings."
                    : "Creates a new independently editable template starting from the default layout."}
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleCreateOrDuplicateSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="new-template-name">Template Name *</Label>
                  <Input
                    id="new-template-name"
                    value={templateModal.name}
                    onChange={(e) =>
                      setTemplateModal((prev) =>
                        prev ? { ...prev, name: e.target.value } : prev,
                      )
                    }
                    placeholder="e.g. Technical Internship Letter"
                    disabled={submittingModal}
                    required
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={templateModal.setAsDefault}
                    disabled={submittingModal}
                    onChange={(e) =>
                      setTemplateModal((prev) =>
                        prev
                          ? { ...prev, setAsDefault: e.target.checked }
                          : prev,
                      )
                    }
                  />
                  Set this template as the active Default
                </label>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setTemplateModal(null)}
                    disabled={submittingModal}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submittingModal}>
                    {submittingModal
                      ? "Saving..."
                      : templateModal.mode === "duplicate"
                        ? "Create Duplicate"
                        : "Create Template"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        ) : null}

        {/* Delete Template Confirmation Modal */}
        {deleteModalOpen ? (
          <Dialog
            open
            onOpenChange={(open) => {
              if (!open && !deletingTemplate) setDeleteModalOpen(false);
            }}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-destructive">
                  <Trash2 className="h-5 w-5" />
                  Delete Certificate Template?
                </DialogTitle>
                <DialogDescription>
                  You are attempting to delete template{" "}
                  <strong className="text-foreground">{template.name}</strong>.
                </DialogDescription>
              </DialogHeader>

              {template.isDefault || templates.length <= 1 ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                  {templates.length <= 1
                    ? "At least one certificate template must remain in the system."
                    : "This template is currently set as Default and is required for default certificate issuance. Please select another template and click 'Set as Default' first before deleting this template."}
                </div>
              ) : (
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-xs text-destructive space-y-1">
                  <p className="font-semibold">
                    Confirm permanent removal of template &quot;{template.name}&quot;
                  </p>
                  <p>
                    Future certificate issuances will no longer list this template. All previously issued certificates remain completely unaffected via their saved snapshots.
                  </p>
                </div>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeleteModalOpen(false)}
                  disabled={deletingTemplate}
                >
                  Cancel
                </Button>
                {!template.isDefault && templates.length > 1 ? (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleConfirmDeleteTemplate}
                    disabled={deletingTemplate}
                  >
                    {deletingTemplate ? "Deleting..." : "Confirm Delete Template"}
                  </Button>
                ) : null}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}
      </div>
    </PageTransition>
  );
}

function NumField({
  label,
  value,
  onChange,
  step = 1,
  disabled = false,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
  step?: number;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-[11px] text-muted-foreground">{label}</Label>
      <Input
        type="number"
        step={step}
        value={Number.isFinite(value) ? value : 0}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="h-8 text-xs"
      />
    </div>
  );
}

function TextStyleFieldsGrid({
  sectionId,
  config,
  showHeight = false,
  disabled = false,
  onChange,
}: {
  sectionId?: string;
  config: PdfTextStyleConfig;
  showHeight?: boolean;
  disabled?: boolean;
  onChange: (patch: Partial<PdfTextStyleConfig>) => void;
}) {
  const validSwatchColor = /^#[0-9a-fA-F]{6}$/.test(config.color || "")
    ? config.color
    : "#0F172A";

  return (
    <div className="space-y-3" data-style-section={sectionId}>
      <div
        className={`grid gap-2 ${
          showHeight ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"
        }`}
      >
        <NumField
          label="X (mm)"
          value={config.x}
          onChange={(x) => onChange({ x })}
          disabled={disabled}
        />
        <NumField
          label="Y (mm)"
          value={config.y}
          onChange={(y) => onChange({ y })}
          disabled={disabled}
        />
        <NumField
          label="Width (mm)"
          value={config.width}
          onChange={(width) => onChange({ width })}
          disabled={disabled}
        />
        {showHeight ? (
          <NumField
            label="Height (mm)"
            value={config.height || 120}
            onChange={(height) => onChange({ height })}
            disabled={disabled}
          />
        ) : null}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">
            Font Family
          </Label>
          <Select
            value={config.fontFamily || "Helvetica"}
            disabled={disabled}
            onValueChange={(v) =>
              onChange({ fontFamily: v as PdfFontFamily })
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Helvetica">Helvetica (Sans)</SelectItem>
              <SelectItem value="TimesRoman">Times New Roman (Serif)</SelectItem>
              <SelectItem value="Courier">Courier (Mono)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <NumField
          label="Font Size (pt)"
          value={config.fontSize}
          step={0.5}
          onChange={(fontSize) => onChange({ fontSize })}
          disabled={disabled}
        />

        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">
            Font Weight
          </Label>
          <Select
            value={config.fontWeight || "normal"}
            disabled={disabled}
            onValueChange={(v) =>
              onChange({ fontWeight: v as PdfFontWeight })
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="normal">Regular</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="semibold">SemiBold</SelectItem>
              <SelectItem value="bold">Bold</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">
            Font Style
          </Label>
          <Select
            value={config.fontStyle || "normal"}
            disabled={disabled}
            onValueChange={(v) =>
              onChange({ fontStyle: v as PdfFontStyle })
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="italic">Italic</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">
            Text Alignment
          </Label>
          <Select
            value={config.textAlign || "left"}
            disabled={disabled}
            onValueChange={(v) => onChange({ textAlign: v as PdfTextAlign })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="center">Center</SelectItem>
              <SelectItem value="right">Right</SelectItem>
              <SelectItem value="justify">Justify</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <NumField
          label="Line Spacing"
          value={config.lineSpacing}
          step={0.05}
          onChange={(lineSpacing) => onChange({ lineSpacing })}
          disabled={disabled}
        />
      </div>

      <div className="space-y-1">
        <Label className="text-[11px] text-muted-foreground">
          Text Color
        </Label>
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            value={validSwatchColor}
            disabled={disabled}
            onChange={(e) => onChange({ color: e.target.value })}
            aria-label={sectionId ? `${sectionId} color swatch` : "Text color swatch"}
            className="h-8 w-10 shrink-0 cursor-pointer rounded border border-border bg-transparent p-0.5"
          />
          <Input
            value={config.color}
            disabled={disabled}
            onChange={(e) => onChange({ color: e.target.value })}
            aria-label={sectionId ? `${sectionId} hex color` : "Text hex color"}
            className="h-8 font-mono text-xs"
          />
        </div>
      </div>
    </div>
  );
}

function StyleBoxControls({
  title,
  sectionId,
  config,
  showHeight = false,
  disabled = false,
  onChange,
}: {
  title: string;
  sectionId?: string;
  config: PdfTextStyleConfig;
  showHeight?: boolean;
  disabled?: boolean;
  onChange: (patch: Partial<PdfTextStyleConfig>) => void;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <TextStyleFieldsGrid
          sectionId={sectionId}
          config={config}
          showHeight={showHeight}
          disabled={disabled}
          onChange={onChange}
        />
      </CardContent>
    </Card>
  );
}
