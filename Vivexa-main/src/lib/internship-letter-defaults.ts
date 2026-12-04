import type { InternshipLetterTemplate } from "@/types/internship-certificate";

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;
export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;

export const TEMPLATE_VARIABLES = [
  { key: "intern_name", label: "Intern Name", example: "Aarav Sharma" },
  { key: "department", label: "Department", example: "Software Engineering" },
  { key: "designation", label: "Role / Designation", example: "Software Engineering Intern" },
  { key: "shift", label: "Internship Shift", example: "Day Shift" },
  { key: "start_date", label: "Start Date", example: "01 Jan 2026" },
  { key: "end_date", label: "End Date", example: "30 Jun 2026" },
  { key: "issue_date", label: "Issue Date", example: "02 Jul 2026" },
  { key: "certificate_id", label: "Certificate ID", example: "VTX-INT-2026-001" },
  { key: "employee_id", label: "Intern / Employee ID", example: "12708" },
  { key: "duration", label: "Duration", example: "6 Months" },
] as const;

export const DEFAULT_INTERNSHIP_LETTER_TEMPLATE: InternshipLetterTemplate = {
  id: "default",
  version: 1,
  name: "Official Vivexa Tech Internship Completion Letter",
  isDefault: true,
  letterheadPath: "/letterhead/internship-letterhead.pdf",
  pageWidthMm: A4_WIDTH_MM,
  pageHeightMm: A4_HEIGHT_MM,
  titleText: "INTERNSHIP COMPLETION CERTIFICATE",
  titleStyle: {
    x: 20,
    y: 68,
    width: 170,
    fontFamily: "Helvetica",
    fontSize: 20,
    fontWeight: "bold",
    fontStyle: "normal",
    textAlign: "center",
    lineSpacing: 1.25,
    color: "#000000",
  },
  bodyTemplate: `TO WHOMSOEVER IT MAY CONCERN

This is to certify that {{intern_name}} (Intern ID: {{employee_id}}) has successfully completed an internship with Vivexa Tech in the {{department}} department ({{shift}}) as {{designation}}, from {{start_date}} to {{end_date}}.

During the tenure of {{duration}}, {{intern_name}} demonstrated strong technical diligence, professionalism, and commitment to assigned responsibilities and project deliverables.

We extend our best wishes to {{intern_name}} for all future academic and professional endeavors.`,
  mainContent: {
    x: 22,
    y: 86,
    width: 166,
    height: 125,
    fontFamily: "Helvetica",
    fontSize: 12.5,
    fontWeight: "normal",
    fontStyle: "normal",
    textAlign: "justify",
    lineSpacing: 1.55,
    color: "#000000",
  },
  qrCode: {
    x: 164,
    y: 230,
    size: 24,
  },
  issueDate: {
    x: 97,
    y: 55,
    width: 90,
    fontFamily: "Helvetica",
    fontSize: 12,
    fontWeight: "medium",
    fontStyle: "italic",
    textAlign: "right",
    lineSpacing: 1.3,
    color: "#000000",
    template: "Date of Issue: {{issue_date}}",
  },
  certificateIdField: {
    x: 22,
    y: 55,
    width: 95,
    fontFamily: "Helvetica",
    fontSize: 12,
    fontWeight: "medium",
    fontStyle: "italic",
    textAlign: "left",
    lineSpacing: 1.3,
    color: "#000000",
    template: "Certificate ID: {{certificate_id}}",
  },
  signatureArea: {
    x: 22,
    y: 212,
    width: 68,
    fontFamily: "Helvetica",
    fontSize: 12,
    fontWeight: "bold",
    fontStyle: "normal",
    textAlign: "left",
    lineSpacing: 1.3,
    color: "#0F172A",
    label: "Vivek\nFounder & Authorized Signatory\nVivexa Tech",
    showLine: true,
  },
  updatedAt: "2026-01-01T00:00:00.000Z",
};

export function formatReadableDate(dateStr?: string): string {
  if (!dateStr) return "—";
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? new Date(`${dateStr}T00:00:00Z`)
    : new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function computeInternshipDurationLabel(
  startDateIsoOrYmd: string,
  endDateIsoOrYmd: string,
): string {
  const s = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(startDateIsoOrYmd)
      ? `${startDateIsoOrYmd}T00:00:00Z`
      : startDateIsoOrYmd,
  );
  const e = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(endDateIsoOrYmd)
      ? `${endDateIsoOrYmd}T00:00:00Z`
      : endDateIsoOrYmd,
  );
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) {
    return "their internship period";
  }
  const diffDays = Math.max(
    1,
    Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1,
  );
  if (diffDays >= 28) {
    const months = Math.max(1, Math.round(diffDays / 30));
    return `${months} ${months === 1 ? "Month" : "Months"}`;
  }
  if (diffDays >= 7) {
    const weeks = Math.max(1, Math.round(diffDays / 7));
    return `${weeks} ${weeks === 1 ? "Week" : "Weeks"}`;
  }
  return `${diffDays} ${diffDays === 1 ? "Day" : "Days"}`;
}

export function renderInternshipTemplateVariables(
  templateText: string,
  variables: Record<string, string>,
): string {
  return String(templateText || "").replace(
    /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,
    (fullMatch, key: string) => {
      return Object.prototype.hasOwnProperty.call(variables, key)
        ? variables[key]
        : fullMatch;
    },
  );
}

export function normalizeInternshipTemplateWithDefaults(
  id: string,
  data?: Partial<InternshipLetterTemplate> | null,
): InternshipLetterTemplate {
  const src = data || {};
  return {
    ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE,
    ...src,
    id,
    name: String(src.name || DEFAULT_INTERNSHIP_LETTER_TEMPLATE.name).trim(),
    version: Math.max(1, Number(src.version || 1)),
    letterheadPath:
      src.letterheadPath || DEFAULT_INTERNSHIP_LETTER_TEMPLATE.letterheadPath,
    titleStyle: {
      ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE.titleStyle,
      ...(src.titleStyle || {}),
    },
    mainContent: {
      ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE.mainContent,
      ...(src.mainContent || {}),
    },
    qrCode: {
      ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE.qrCode,
      ...(src.qrCode || {}),
    },
    issueDate: {
      ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE.issueDate,
      ...(src.issueDate || {}),
    },
    certificateIdField: {
      ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE.certificateIdField,
      ...(src.certificateIdField || {}),
    },
    signatureArea: {
      ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE.signatureArea,
      ...(src.signatureArea || {}),
    },
  };
}
