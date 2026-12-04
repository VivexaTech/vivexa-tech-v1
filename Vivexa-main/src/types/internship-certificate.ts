export type PdfFontFamily = "Helvetica" | "TimesRoman" | "Courier";
export type PdfFontWeight = "normal" | "medium" | "semibold" | "bold";
export type PdfFontStyle = "normal" | "italic";
export type PdfTextAlign = "left" | "center" | "right" | "justify";

export interface PdfTextStyleConfig {
  x: number; // mm from left of A4 (0..210)
  y: number; // mm from top of A4 (0..297)
  width: number; // mm
  height?: number; // mm
  fontFamily: PdfFontFamily;
  fontSize: number; // pt
  fontWeight: PdfFontWeight;
  fontStyle: PdfFontStyle;
  textAlign: PdfTextAlign;
  lineSpacing: number; // multiplier e.g. 1.5
  color: string; // #RRGGBB
}

export interface PdfQrConfig {
  x: number; // mm from left
  y: number; // mm from top
  size: number; // mm square
}

export interface PdfLabeledFieldConfig extends PdfTextStyleConfig {
  template: string; // e.g. "Issue Date: {{issue_date}}" or "Certificate ID: {{certificate_id}}"
}

export interface PdfSignatureConfig extends PdfTextStyleConfig {
  label: string;
  signatureImageUrl?: string;
  showLine?: boolean;
}

export interface InternshipLetterTemplate {
  id: string;
  version: number;
  name: string;
  isDefault?: boolean;
  letterheadPath: string;
  letterheadUrl?: string;
  letterheadPdfBase64?: string;
  letterheadFileName?: string;
  pageWidthMm: number; // 210
  pageHeightMm: number; // 297
  titleText: string;
  titleStyle: PdfTextStyleConfig;
  bodyTemplate: string;
  mainContent: PdfTextStyleConfig & { height: number };
  qrCode: PdfQrConfig;
  issueDate: PdfLabeledFieldConfig;
  certificateIdField: PdfLabeledFieldConfig;
  signatureArea: PdfSignatureConfig;
  createdAt?: string;
  updatedAt: string;
  updatedBy?: string;
}

export type InternshipCertificateStatus =
  | "valid"
  | "revoked"
  | "superseded"
  | "deleted";

export interface CertificateReissueLogEntry {
  action: "issued" | "downloaded" | "reissued" | "corrected" | "revoked" | "deleted";
  byEmail: string;
  byName?: string;
  at: string;
  note?: string;
  replacementCertificateId?: string;
}

export interface InternshipCertificateRecord {
  id: string; // VTX-INT-2026-001
  certificateId: string;
  internUid: string;
  internNameSnapshot: string;
  departmentSnapshot: string;
  designationSnapshot: string;
  shiftSnapshot?: string;
  startDateSnapshot: string; // YYYY-MM-DD
  endDateSnapshot: string; // YYYY-MM-DD
  issueDate: string; // YYYY-MM-DD
  issueYear: number;
  titleSnapshot: string;
  renderedContentSnapshot: string;
  variablesSnapshot: Record<string, string>;
  templateId?: string;
  templateNameSnapshot?: string;
  templateVersion: number;
  templateSnapshot: InternshipLetterTemplate;
  verificationUrl: string;
  pdfUrl?: string;
  status: InternshipCertificateStatus;
  createdBy: {
    uid: string;
    name: string;
    email: string;
  };
  createdAt: string;
  reissueHistory: CertificateReissueLogEntry[];
  replacedCertificateId?: string;
  replacedByCertificateId?: string;
  correctionReason?: string;
  deletedAt?: string;
  deletedBy?: {
    uid: string;
    name: string;
    email: string;
  };
  deletionReason?: string;
}
