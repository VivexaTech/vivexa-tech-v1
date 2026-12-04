import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { FieldValue } from "firebase-admin/firestore";
import { PDFDocument } from "pdf-lib";
import { getAdminDb, isVivexaAdminConfigured } from "@/lib/firebase/admin";
import { ApiAuthError } from "@/lib/firebase/verify-vivexa-request";
import {
  cloudinary,
  ensureSharedCloudinaryConfig,
  getSharedCloudinaryCloudName,
} from "@/lib/cloudinary";
import { buildVerificationUrl } from "@/lib/utils";
import { parseStrictYmdDate } from "@/lib/date-validation";
import { normalizeInternshipShift } from "@/types/employee";
import {
  EMPLOYEES_COLLECTION,
} from "@/lib/constants";
import {
  INTERNSHIP_CERTIFICATES_COLLECTION,
  INTERNSHIP_DEFAULT_TEMPLATE_DOC,
  INTERNSHIP_TEMPLATES_COLLECTION,
} from "@/lib/unified-constants";
import {
  computeInternshipDurationLabel,
  DEFAULT_INTERNSHIP_LETTER_TEMPLATE,
  formatReadableDate,
  normalizeInternshipTemplateWithDefaults,
  renderInternshipTemplateVariables,
} from "@/lib/internship-letter-defaults";
import { generateInternshipLetterPdfBytes } from "@/lib/internship-letter-pdf";
import type {
  CertificateReissueLogEntry,
  InternshipCertificateRecord,
  InternshipLetterTemplate,
} from "@/types/internship-certificate";

export function isSafeHttpsUrl(value?: string | null): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function formatInternshipCertificateId(year: number, sequence: number): string {
  if (!Number.isInteger(year) || year < 2000 || year > 2999) {
    throw new Error("Invalid certificate issue year.");
  }
  if (!Number.isInteger(sequence) || sequence < 1) {
    throw new Error("Invalid certificate sequence.");
  }
  return `VTX-INT-${year}-${String(sequence).padStart(3, "0")}`;
}

export async function readOfficialLetterheadPdfBytes(): Promise<{
  bytes: Uint8Array | null;
  exists: boolean;
  absolutePath: string;
}> {
  const absolutePath = path.join(
    process.cwd(),
    "public",
    "letterhead",
    "internship-letterhead.pdf",
  );
  if (!existsSync(absolutePath)) {
    return { bytes: null, exists: false, absolutePath };
  }
  const buffer = await readFile(absolutePath);
  return {
    bytes: new Uint8Array(buffer),
    exists: true,
    absolutePath,
  };
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function buildTemplateSlugId(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  const suffix = randomUUID().slice(0, 6);
  return `tpl-${base || "template"}-${suffix}`;
}

export function assertAuthorizedTemplateEditor(
  actor: {
    isPrimarySuperAdmin?: boolean;
    isGlobalSuperAdmin?: boolean;
    isSuperAdmin?: boolean;
    capabilities?: { canManageSettings?: boolean };
  },
  resolved: { employees?: string },
): void {
  const isAuthorized =
    Boolean(actor.isPrimarySuperAdmin) ||
    Boolean(actor.isGlobalSuperAdmin) ||
    Boolean(actor.isSuperAdmin) ||
    Boolean(actor.capabilities?.canManageSettings) ||
    resolved.employees === "full";
  if (!isAuthorized) {
    throw new ApiAuthError(
      403,
      "Forbidden: Only authorized Vivexa Tech admins with full Employees or Settings rights may manage internship letter templates.",
    );
  }
}

export async function resolveLetterheadBytesForTemplate(
  template?: Partial<InternshipLetterTemplate> | null,
): Promise<{
  bytes: Uint8Array | null;
  exists: boolean;
  source: "embedded" | "remote" | "default" | "none";
}> {
  if (
    typeof template?.letterheadPdfBase64 === "string" &&
    template.letterheadPdfBase64.trim()
  ) {
    try {
      const buf = Buffer.from(template.letterheadPdfBase64.trim(), "base64");
      if (buf.byteLength >= 5 && buf.subarray(0, 5).toString("utf8") === "%PDF-") {
        return { bytes: new Uint8Array(buf), exists: true, source: "embedded" };
      }
    } catch {
      // Fall back cleanly if base64 payload was malformed
    }
  }

  if (isSafeHttpsUrl(template?.letterheadUrl)) {
    try {
      const res = await fetch(template!.letterheadUrl!);
      if (res.ok) {
        const bytes = new Uint8Array(await res.arrayBuffer());
        if (
          bytes.byteLength >= 5 &&
          Buffer.from(bytes.subarray(0, 5)).toString("utf8") === "%PDF-"
        ) {
          return { bytes, exists: true, source: "remote" };
        }
      }
    } catch {
      // Fall back to default official letterhead if remote fetch fails
    }
  }

  const official = await readOfficialLetterheadPdfBytes();
  if (official.exists && official.bytes) {
    return { bytes: official.bytes, exists: true, source: "default" };
  }
  return { bytes: null, exists: false, source: "none" };
}

export async function uploadTemplateLetterheadPdf(
  pdfBytes: Uint8Array,
  fileName: string,
): Promise<{
  letterheadPdfBase64?: string;
  letterheadUrl?: string;
  letterheadFileName: string;
  storage: "embedded" | "cloudinary";
}> {
  const cleanName =
    String(fileName || "custom-letterhead.pdf")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 120) || "custom-letterhead.pdf";

  if (pdfBytes.byteLength < 5 || pdfBytes.byteLength > 4 * 1024 * 1024) {
    throw new ApiAuthError(400, "Letterhead PDF must be under 4 MB.");
  }
  const header = Buffer.from(pdfBytes.subarray(0, 5)).toString("utf8");
  if (header !== "%PDF-") {
    throw new ApiAuthError(400, "Uploaded file must be a valid PDF document.");
  }

  try {
    const doc = await PDFDocument.load(pdfBytes);
    if (doc.getPageCount() < 1) {
      throw new ApiAuthError(400, "Uploaded PDF has no pages.");
    }
  } catch (err) {
    if (err instanceof ApiAuthError) throw err;
    throw new ApiAuthError(
      400,
      "Unable to parse uploaded PDF. Export a standard unencrypted A4 PDF.",
    );
  }

  // Embed compact letterheads (<500 KB) directly so every template and certificate snapshot stays 100% self-contained
  if (pdfBytes.byteLength <= 500 * 1024) {
    return {
      letterheadPdfBase64: Buffer.from(pdfBytes).toString("base64"),
      letterheadFileName: cleanName,
      storage: "embedded",
    };
  }

  const cloudName = getSharedCloudinaryCloudName();
  if (
    !cloudName ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    throw new ApiAuthError(
      400,
      "PDF exceeds 500 KB embedded size limit and Cloudinary signed upload is not configured. Please upload a PDF under 500 KB.",
    );
  }

  ensureSharedCloudinaryConfig();
  const base64DataUri = `data:application/pdf;base64,${Buffer.from(pdfBytes).toString("base64")}`;
  const uploaded = await cloudinary.uploader.upload(base64DataUri, {
    folder: "vivexa/letterheads",
    public_id: `lh-${Date.now()}-${randomUUID().slice(0, 8)}`,
    resource_type: "raw",
    overwrite: false,
  });

  return {
    letterheadUrl: uploaded.secure_url,
    letterheadFileName: cleanName,
    storage: "cloudinary",
  };
}

export async function listInternshipTemplates(): Promise<InternshipLetterTemplate[]> {
  if (!isVivexaAdminConfigured()) {
    return [{ ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE, isDefault: true }];
  }
  const db = getAdminDb();
  if (!db) {
    return [{ ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE, isDefault: true }];
  }

  const colRef = db.collection(INTERNSHIP_TEMPLATES_COLLECTION);
  const snap = await colRef.get();

  if (snap.empty) {
    const nowIso = new Date().toISOString();
    const initialTemplate: InternshipLetterTemplate = stripUndefinedDeep({
      ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE,
      id: INTERNSHIP_DEFAULT_TEMPLATE_DOC,
      isDefault: true,
      createdAt: nowIso,
      updatedAt: nowIso,
      updatedBy: "system-default",
    });
    try {
      await colRef.doc(INTERNSHIP_DEFAULT_TEMPLATE_DOC).create(initialTemplate);
      return [initialTemplate];
    } catch {
      // Concurrent seed race — re-read
      const refreshed = await colRef.get();
      if (!refreshed.empty) {
        return refreshed.docs.map((d) =>
          normalizeInternshipTemplateWithDefaults(
            d.id,
            d.data() as Partial<InternshipLetterTemplate>,
          ),
        );
      }
      return [initialTemplate];
    }
  }

  const templates = snap.docs.map((d) =>
    normalizeInternshipTemplateWithDefaults(
      d.id,
      d.data() as Partial<InternshipLetterTemplate>,
    ),
  );

  // Safe lossless migration from single-template ("default") to multi-template structure
  const hasExplicitDefault = templates.some((t) => t.isDefault === true);
  if (!hasExplicitDefault) {
    const legacyTarget =
      templates.find((t) => t.id === INTERNSHIP_DEFAULT_TEMPLATE_DOC) ||
      templates[0];
    if (legacyTarget) {
      legacyTarget.isDefault = true;
      const nowIso = new Date().toISOString();
      await colRef.doc(legacyTarget.id).set(
        {
          id: legacyTarget.id,
          isDefault: true,
          createdAt: legacyTarget.createdAt || legacyTarget.updatedAt || nowIso,
        },
        { merge: true },
      );
    }
  }

  return templates.sort((a, b) => {
    if (Boolean(a.isDefault) !== Boolean(b.isDefault)) {
      return a.isDefault ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

export async function getInternshipTemplateById(
  templateId: string,
): Promise<InternshipLetterTemplate | null> {
  const templates = await listInternshipTemplates();
  return templates.find((t) => t.id === templateId) || null;
}

export async function getActiveInternshipTemplate(): Promise<InternshipLetterTemplate> {
  const templates = await listInternshipTemplates();
  return (
    templates.find((t) => t.isDefault) ||
    templates[0] ||
    DEFAULT_INTERNSHIP_LETTER_TEMPLATE
  );
}

export async function createInternshipTemplate(
  input: {
    name: string;
    duplicateFromId?: string;
    setAsDefault?: boolean;
  },
  actor: { email: string; uid: string; displayName: string },
): Promise<InternshipLetterTemplate> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
    );
  }
  const db = getAdminDb();
  if (!db) {
    throw new ApiAuthError(503, "Vivexa Firestore Admin unavailable.");
  }

  const trimmedName = String(input.name || "").trim();
  if (trimmedName.length < 2 || trimmedName.length > 120) {
    throw new ApiAuthError(
      400,
      "Template name must be between 2 and 120 characters.",
    );
  }

  const existing = await listInternshipTemplates();
  if (
    existing.some(
      (t) => t.name.trim().toLowerCase() === trimmedName.toLowerCase(),
    )
  ) {
    throw new ApiAuthError(409, "A template with this name already exists.");
  }

  const source = input.duplicateFromId
    ? existing.find((t) => t.id === input.duplicateFromId)
    : undefined;
  if (input.duplicateFromId && !source) {
    throw new ApiAuthError(404, "Source template to duplicate was not found.");
  }

  const newId = buildTemplateSlugId(trimmedName);
  const nowIso = new Date().toISOString();
  const base = source || DEFAULT_INTERNSHIP_LETTER_TEMPLATE;
  const created: InternshipLetterTemplate = stripUndefinedDeep({
    ...normalizeInternshipTemplateWithDefaults(newId, base),
    id: newId,
    name: trimmedName,
    version: 1,
    isDefault: Boolean(input.setAsDefault),
    createdAt: nowIso,
    updatedAt: nowIso,
    updatedBy: actor.email,
  });

  const colRef = db.collection(INTERNSHIP_TEMPLATES_COLLECTION);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(colRef);
    if (created.isDefault) {
      for (const docSnap of snap.docs) {
        if (docSnap.data()?.isDefault === true) {
          tx.update(docSnap.ref, { isDefault: false });
        }
      }
    }
    tx.create(colRef.doc(newId), created);
  });

  await db.collection("audit_logs").add({
    actorId: actor.uid,
    actorName: actor.displayName,
    actorEmail: actor.email,
    action: input.duplicateFromId
      ? "internship_template.duplicate"
      : "internship_template.create",
    module: "employees",
    resourceType: "internship_letter_template",
    resourceId: newId,
    resourceName: trimmedName,
    details: {
      duplicateFromId: input.duplicateFromId || null,
      isDefault: Boolean(created.isDefault),
    },
    timestamp: FieldValue.serverTimestamp(),
  });

  return created;
}

export async function setDefaultInternshipTemplate(
  templateId: string,
  actor: { email: string; uid: string; displayName: string },
): Promise<InternshipLetterTemplate> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
    );
  }
  const db = getAdminDb();
  if (!db) {
    throw new ApiAuthError(503, "Vivexa Firestore Admin unavailable.");
  }

  await listInternshipTemplates();
  const colRef = db.collection(INTERNSHIP_TEMPLATES_COLLECTION);

  const updated = await db.runTransaction(async (tx) => {
    const snap = await tx.get(colRef);
    const targetDoc = snap.docs.find((d) => d.id === templateId);
    if (!targetDoc) {
      throw new ApiAuthError(404, "Template not found.");
    }

    const nowIso = new Date().toISOString();
    for (const docSnap of snap.docs) {
      const shouldBeDefault = docSnap.id === templateId;
      if (Boolean(docSnap.data()?.isDefault) !== shouldBeDefault) {
        tx.update(docSnap.ref, {
          isDefault: shouldBeDefault,
          ...(shouldBeDefault ? { updatedAt: nowIso } : {}),
        });
      }
    }

    return {
      ...normalizeInternshipTemplateWithDefaults(
        targetDoc.id,
        targetDoc.data() as Partial<InternshipLetterTemplate>,
      ),
      isDefault: true,
    };
  });

  await db.collection("audit_logs").add({
    actorId: actor.uid,
    actorName: actor.displayName,
    actorEmail: actor.email,
    action: "internship_template.set_default",
    module: "employees",
    resourceType: "internship_letter_template",
    resourceId: templateId,
    resourceName: updated.name,
    timestamp: FieldValue.serverTimestamp(),
  });

  return updated;
}

export async function deleteInternshipTemplate(
  templateId: string,
  actor: { email: string; uid: string; displayName: string },
): Promise<{ deletedId: string; deletedName: string }> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
    );
  }
  const db = getAdminDb();
  if (!db) {
    throw new ApiAuthError(503, "Vivexa Firestore Admin unavailable.");
  }

  await listInternshipTemplates();
  const colRef = db.collection(INTERNSHIP_TEMPLATES_COLLECTION);

  const deletedMeta = await db.runTransaction(async (tx) => {
    const snap = await tx.get(colRef);
    const targetDoc = snap.docs.find((d) => d.id === templateId);
    if (!targetDoc) {
      throw new ApiAuthError(404, "Template not found.");
    }
    if (snap.docs.length <= 1) {
      throw new ApiAuthError(
        409,
        "At least one certificate template must remain available.",
      );
    }
    const targetData = normalizeInternshipTemplateWithDefaults(
      targetDoc.id,
      targetDoc.data() as Partial<InternshipLetterTemplate>,
    );
    if (targetData.isDefault) {
      throw new ApiAuthError(
        409,
        "Cannot delete the active Default template. Set another template as Default first.",
      );
    }

    tx.delete(targetDoc.ref);
    return { deletedId: targetDoc.id, deletedName: targetData.name };
  });

  await db.collection("audit_logs").add({
    actorId: actor.uid,
    actorName: actor.displayName,
    actorEmail: actor.email,
    action: "internship_template.delete",
    module: "employees",
    resourceType: "internship_letter_template",
    resourceId: deletedMeta.deletedId,
    resourceName: deletedMeta.deletedName,
    timestamp: FieldValue.serverTimestamp(),
  });

  return deletedMeta;
}

export async function saveInternshipTemplate(
  templateInput: Partial<InternshipLetterTemplate>,
  actor: { email: string; uid: string; displayName: string },
  targetTemplateId?: string,
): Promise<InternshipLetterTemplate> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
    );
  }
  const db = getAdminDb();
  if (!db) {
    throw new ApiAuthError(503, "Vivexa Firestore Admin unavailable.");
  }

  await listInternshipTemplates();
  const resolvedId =
    targetTemplateId?.trim() ||
    templateInput.id?.trim() ||
    INTERNSHIP_DEFAULT_TEMPLATE_DOC;

  const colRef = db.collection(INTERNSHIP_TEMPLATES_COLLECTION);
  const saved = await db.runTransaction(async (tx) => {
    const snap = await tx.get(colRef);
    const targetDoc = snap.docs.find((d) => d.id === resolvedId);
    if (!targetDoc) {
      throw new ApiAuthError(404, "Template not found.");
    }

    const current = normalizeInternshipTemplateWithDefaults(
      targetDoc.id,
      targetDoc.data() as Partial<InternshipLetterTemplate>,
    );
    const trimmedName = String(templateInput.name ?? current.name).trim();
    if (trimmedName.length < 2 || trimmedName.length > 120) {
      throw new ApiAuthError(
        400,
        "Template name must be between 2 and 120 characters.",
      );
    }

    const nameCollision = snap.docs.some((d) => {
      if (d.id === resolvedId) return false;
      const otherName = String(d.data()?.name || "").trim().toLowerCase();
      return otherName === trimmedName.toLowerCase();
    });
    if (nameCollision) {
      throw new ApiAuthError(409, "Another template already uses this name.");
    }

    const nextVersion = Number(current.version || 0) + 1;
    const makeDefault =
      templateInput.isDefault === true ? true : Boolean(current.isDefault);

    const next: InternshipLetterTemplate = {
      ...current,
      ...templateInput,
      id: resolvedId,
      name: trimmedName,
      isDefault: makeDefault,
      version: nextVersion,
      letterheadPath:
        templateInput.letterheadPath ||
        current.letterheadPath ||
        DEFAULT_INTERNSHIP_LETTER_TEMPLATE.letterheadPath,
      titleStyle: { ...current.titleStyle, ...(templateInput.titleStyle || {}) },
      mainContent: { ...current.mainContent, ...(templateInput.mainContent || {}) },
      qrCode: { ...current.qrCode, ...(templateInput.qrCode || {}) },
      issueDate: { ...current.issueDate, ...(templateInput.issueDate || {}) },
      certificateIdField: {
        ...current.certificateIdField,
        ...(templateInput.certificateIdField || {}),
      },
      signatureArea: {
        ...current.signatureArea,
        ...(templateInput.signatureArea || {}),
      },
      createdAt: current.createdAt || current.updatedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: actor.email,
    };

    if (
      templateInput.letterheadUrl !== undefined &&
      !templateInput.letterheadUrl
    ) {
      delete next.letterheadUrl;
    }
    if (
      templateInput.letterheadPdfBase64 !== undefined &&
      !templateInput.letterheadPdfBase64
    ) {
      delete next.letterheadPdfBase64;
    }
    if (
      templateInput.letterheadFileName !== undefined &&
      !templateInput.letterheadFileName
    ) {
      delete next.letterheadFileName;
    }
    if (
      (templateInput.signatureArea && !templateInput.signatureArea.signatureImageUrl) ||
      !next.signatureArea.signatureImageUrl
    ) {
      delete next.signatureArea.signatureImageUrl;
    }

    const cleanNext = stripUndefinedDeep(next);

    if (templateInput.isDefault === true) {
      for (const docSnap of snap.docs) {
        if (docSnap.id !== resolvedId && docSnap.data()?.isDefault === true) {
          tx.update(docSnap.ref, { isDefault: false });
        }
      }
    }

    tx.set(targetDoc.ref, cleanNext, { merge: false });
    return cleanNext;
  });

  await db.collection("audit_logs").add({
    actorId: actor.uid,
    actorName: actor.displayName,
    actorEmail: actor.email,
    action: "internship_template.update",
    module: "employees",
    resourceType: "internship_letter_template",
    resourceId: resolvedId,
    resourceName: saved.name,
    details: { version: saved.version, isDefault: Boolean(saved.isDefault) },
    timestamp: FieldValue.serverTimestamp(),
  });

  return saved;
}

export async function resetInternshipTemplateToDefault(
  actor: {
    email: string;
    uid: string;
    displayName: string;
  },
  targetTemplateId?: string,
): Promise<InternshipLetterTemplate> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
    );
  }
  const db = getAdminDb();
  if (!db) {
    throw new ApiAuthError(503, "Vivexa Firestore Admin unavailable.");
  }

  await listInternshipTemplates();
  const resolvedId = targetTemplateId?.trim() || INTERNSHIP_DEFAULT_TEMPLATE_DOC;
  const docRef = db.collection(INTERNSHIP_TEMPLATES_COLLECTION).doc(resolvedId);
  const existingSnap = await docRef.get();
  if (!existingSnap.exists) {
    throw new ApiAuthError(404, "Template not found.");
  }
  const existingData = existingSnap.data() as Partial<InternshipLetterTemplate>;
  const currentVersion = Number(existingData.version || 1);

  const restored: InternshipLetterTemplate = stripUndefinedDeep({
    ...DEFAULT_INTERNSHIP_LETTER_TEMPLATE,
    id: resolvedId,
    name: existingData.name || DEFAULT_INTERNSHIP_LETTER_TEMPLATE.name,
    isDefault: Boolean(existingData.isDefault),
    version: currentVersion + 1,
    createdAt:
      existingData.createdAt || existingData.updatedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    updatedBy: actor.email,
  });

  await docRef.set(restored, { merge: false });

  await db.collection("audit_logs").add({
    actorId: actor.uid,
    actorName: actor.displayName,
    actorEmail: actor.email,
    action: "internship_template.reset_default",
    module: "employees",
    resourceType: "internship_letter_template",
    resourceId: resolvedId,
    resourceName: restored.name,
    details: { version: restored.version },
    timestamp: FieldValue.serverTimestamp(),
  });

  return restored;
}

async function maybeUploadPdfToCloudinary(
  certificateId: string,
  pdfBytes: Uint8Array,
): Promise<string | undefined> {
  const cloudName = getSharedCloudinaryCloudName();
  if (
    !cloudName ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    return undefined;
  }

  try {
    ensureSharedCloudinaryConfig();
    const base64 = `data:application/pdf;base64,${Buffer.from(pdfBytes).toString("base64")}`;
    const uploaded = await cloudinary.uploader.upload(base64, {
      folder: "vivexa/internship-letters",
      public_id: certificateId,
      resource_type: "raw",
      overwrite: true,
    });
    return uploaded.secure_url;
  } catch (err) {
    console.warn("Optional Cloudinary archival upload for internship letter skipped:", err);
    return undefined;
  }
}

export const DUPLICATE_CERTIFICATE_ID_MESSAGE =
  "This Certificate ID is already in use. Please choose another ID.";

export function normalizeCustomCertificateId(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = String(raw || "").trim().toUpperCase();
  if (!normalized) {
    return {
      valid: false,
      normalized,
      error: "Certificate ID cannot be empty.",
    };
  }
  if (normalized.startsWith("VIT-")) {
    return {
      valid: false,
      normalized,
      error:
        "Certificate IDs starting with VIT- are reserved for Vivexa Institute of Technology.",
    };
  }
  if (!/^[A-Z0-9][A-Z0-9_-]{2,49}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error:
        "Certificate ID must be 3–50 characters using letters, numbers, hyphens (-), or underscores (_).",
    };
  }
  return { valid: true, normalized };
}

async function resolveNextFreeSequentialCertificateId(
  db: FirebaseFirestore.Firestore,
  issueYear: number,
  tx?: FirebaseFirestore.Transaction,
): Promise<{ certificateId: string; sequence: number }> {
  const counterDocId = `internship_cert_${issueYear}`;
  const counterRef = db.collection("counters").doc(counterDocId);
  const counterSnap = tx ? await tx.get(counterRef) : await counterRef.get();
  let seq = counterSnap.exists ? Number(counterSnap.data()?.value || 0) + 1 : 1;

  for (let attempts = 0; attempts < 200; attempts++) {
    const candidate = formatInternshipCertificateId(issueYear, seq);
    const certRef = db.collection(INTERNSHIP_CERTIFICATES_COLLECTION).doc(candidate);
    const snap = tx ? await tx.get(certRef) : await certRef.get();
    if (!snap.exists) {
      return { certificateId: candidate, sequence: seq };
    }
    seq += 1;
  }

  throw new ApiAuthError(
    409,
    "Unable to allocate sequential Certificate ID. Retry issuance.",
  );
}

export async function checkInternshipCertificateIdAvailability(params: {
  issueDate?: string;
  certificateId?: string;
}): Promise<{
  suggestedCertificateId: string;
  issueDate: string;
  available: boolean;
  normalizedCertificateId?: string;
  error?: string;
}> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
    );
  }
  const db = getAdminDb();
  if (!db) {
    throw new ApiAuthError(503, "Vivexa Firestore Admin unavailable.");
  }

  const issueDateYmd = params.issueDate?.trim() || new Date().toISOString().slice(0, 10);
  if (!parseStrictYmdDate(issueDateYmd)) {
    throw new ApiAuthError(400, "Issue Date must be a valid YYYY-MM-DD date.");
  }
  const issueYear = Number(issueDateYmd.slice(0, 4));
  const { certificateId: suggestedCertificateId } =
    await resolveNextFreeSequentialCertificateId(db, issueYear);

  if (params.certificateId === undefined) {
    return {
      suggestedCertificateId,
      issueDate: issueDateYmd,
      available: true,
    };
  }

  const check = normalizeCustomCertificateId(params.certificateId);
  if (!check.valid) {
    return {
      suggestedCertificateId,
      issueDate: issueDateYmd,
      available: false,
      normalizedCertificateId: check.normalized,
      error: check.error,
    };
  }

  const [certSnap, empCollisionSnap] = await Promise.all([
    db
      .collection(INTERNSHIP_CERTIFICATES_COLLECTION)
      .doc(check.normalized)
      .get(),
    db.collection(EMPLOYEES_COLLECTION).doc(check.normalized).get(),
  ]);

  if (certSnap.exists || empCollisionSnap.exists) {
    return {
      suggestedCertificateId,
      issueDate: issueDateYmd,
      available: false,
      normalizedCertificateId: check.normalized,
      error: DUPLICATE_CERTIFICATE_ID_MESSAGE,
    };
  }

  return {
    suggestedCertificateId,
    issueDate: issueDateYmd,
    available: true,
    normalizedCertificateId: check.normalized,
  };
}

export interface IssueInternshipCertificateInput {
  internUid: string;
  templateId?: string;
  department?: string;
  startDate?: string;
  endDate?: string;
  issueDate?: string;
  customCertificateId?: string;
  mode?: "auto" | "correction";
  targetCertificateId?: string;
  correctionReason?: string;
}

export async function issueInternshipCertificate(
  input: IssueInternshipCertificateInput,
  actor: { uid: string; email: string; displayName: string },
): Promise<{
  record: InternshipCertificateRecord;
  alreadyIssued: boolean;
  usedLetterhead: boolean;
}> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Vivexa Firebase Admin SDK is not configured.",
    );
  }
  const db = getAdminDb();
  if (!db) {
    throw new ApiAuthError(503, "Vivexa Firestore Admin unavailable.");
  }

  const internUid = String(input.internUid || "").trim();
  if (!internUid) {
    throw new ApiAuthError(400, "internUid is required.");
  }

  const isCorrection = input.mode === "correction";
  if (isCorrection && (!input.targetCertificateId || !input.correctionReason?.trim())) {
    throw new ApiAuthError(
      400,
      "Correction workflow requires both targetCertificateId and correctionReason.",
    );
  }

  let customCertificateId: string | undefined;
  if (input.customCertificateId !== undefined) {
    const validated = normalizeCustomCertificateId(input.customCertificateId);
    if (!validated.valid) {
      throw new ApiAuthError(400, validated.error || "Invalid Certificate ID.");
    }
    customCertificateId = validated.normalized;
  }

  let issueDateYmd = new Date().toISOString().slice(0, 10);
  if (input.issueDate !== undefined && input.issueDate.trim() !== "") {
    const cleanIssue = input.issueDate.trim();
    if (!parseStrictYmdDate(cleanIssue)) {
      throw new ApiAuthError(400, "Issue Date must be a valid YYYY-MM-DD date.");
    }
    issueDateYmd = cleanIssue;
  }
  const issueYear = Number(issueDateYmd.slice(0, 4));

  let template: InternshipLetterTemplate;
  if (input.templateId?.trim()) {
    const chosen = await getInternshipTemplateById(input.templateId.trim());
    if (!chosen) {
      throw new ApiAuthError(404, "Selected certificate template was not found.");
    }
    template = chosen;
  } else {
    template = await getActiveInternshipTemplate();
  }

  const letterhead = await resolveLetterheadBytesForTemplate(template);
  const frozenTemplateSnapshot: InternshipLetterTemplate = stripUndefinedDeep({
    ...template,
    titleStyle: { ...template.titleStyle },
    mainContent: { ...template.mainContent },
    qrCode: { ...template.qrCode },
    issueDate: { ...template.issueDate },
    certificateIdField: { ...template.certificateIdField },
    signatureArea: { ...template.signatureArea },
    ...(letterhead.bytes &&
    letterhead.bytes.byteLength <= 550 * 1024 &&
    !template.letterheadPdfBase64
      ? {
          letterheadPdfBase64: Buffer.from(letterhead.bytes).toString("base64"),
        }
      : {}),
  });

  let sigBytes: Uint8Array | null = null;
  if (isSafeHttpsUrl(template.signatureArea.signatureImageUrl)) {
    try {
      const imgRes = await fetch(template.signatureArea.signatureImageUrl!);
      if (imgRes.ok) {
        sigBytes = new Uint8Array(await imgRes.arrayBuffer());
      }
    } catch {
      // Optional signature asset
    }
  }

  const empRef = db.collection(EMPLOYEES_COLLECTION).doc(internUid);
  const counterDocId = `internship_cert_${issueYear}`;
  const counterRef = db.collection("counters").doc(counterDocId);

  let txOutcome: {
    record: InternshipCertificateRecord;
    alreadyIssued: boolean;
  };

  try {
    txOutcome = await db.runTransaction(async (tx) => {
      // 1. All reads MUST happen before any writes in Firestore transactions
      const empSnap = await tx.get(empRef);
      if (!empSnap.exists) {
        throw new ApiAuthError(404, "Intern record not found.");
      }
      const emp = empSnap.data() as Record<string, unknown>;
      if (emp.employeeType !== "Intern") {
        throw new ApiAuthError(
          400,
          "Internship completion letters can only be issued for Intern records.",
        );
      }

      if (customCertificateId) {
        const customCertRef = db
          .collection(INTERNSHIP_CERTIFICATES_COLLECTION)
          .doc(customCertificateId);
        const [collisionSnap, empIdCollisionSnap] = await Promise.all([
          tx.get(customCertRef),
          tx.get(db.collection(EMPLOYEES_COLLECTION).doc(customCertificateId)),
        ]);
        if (collisionSnap.exists || empIdCollisionSnap.exists) {
          throw new ApiAuthError(409, DUPLICATE_CERTIFICATE_ID_MESSAGE);
        }
      }

      if (!isCorrection) {
        const existingValidQuery = db
          .collection(INTERNSHIP_CERTIFICATES_COLLECTION)
          .where("internUid", "==", internUid)
          .where("status", "==", "valid")
          .limit(1);
        const existingValidSnap = await tx.get(existingValidQuery);
        if (!existingValidSnap.empty) {
          return {
            record: existingValidSnap.docs[0].data() as InternshipCertificateRecord,
            alreadyIssued: true,
          };
        }
      }

      let oldSnap: FirebaseFirestore.DocumentSnapshot | null = null;
      if (isCorrection && input.targetCertificateId) {
        const oldRef = db
          .collection(INTERNSHIP_CERTIFICATES_COLLECTION)
          .doc(input.targetCertificateId);
        oldSnap = await tx.get(oldRef);
        if (!oldSnap.exists) {
          throw new ApiAuthError(404, "Target certificate to replace was not found.");
        }
      }

      let certificateId = customCertificateId;
      let nextSeq: number | null = null;
      if (!certificateId) {
        const allocated = await resolveNextFreeSequentialCertificateId(
          db,
          issueYear,
          tx,
        );
        certificateId = allocated.certificateId;
        nextSeq = allocated.sequence;
      }

      const startDateYmd =
        input.startDate?.trim() ||
        (typeof emp.internshipStartDate === "string" && emp.internshipStartDate) ||
        (typeof emp.joinedDate === "string" ? emp.joinedDate.slice(0, 10) : issueDateYmd);
      const endDateYmd =
        input.endDate?.trim() ||
        (typeof emp.internshipEndDate === "string" && emp.internshipEndDate) ||
        issueDateYmd;

      const internName = String(emp.name || "").trim();
      const designation = String(emp.designation || "Intern").trim();
      const department =
        input.department?.trim() ||
        (typeof emp.department === "string" && emp.department.trim()) ||
        designation;
      const shiftSnapshot =
        normalizeInternshipShift(emp.internshipShift) || "Not Specified";
      const employeeCode = String(emp.employeeId || internUid);

      const certRef = db
        .collection(INTERNSHIP_CERTIFICATES_COLLECTION)
        .doc(certificateId);
      const verificationUrl = buildVerificationUrl(certificateId);
      const variables: Record<string, string> = {
        intern_name: internName,
        department,
        designation,
        shift: shiftSnapshot,
        start_date: formatReadableDate(startDateYmd),
        end_date: formatReadableDate(endDateYmd),
        issue_date: formatReadableDate(issueDateYmd),
        certificate_id: certificateId,
        employee_id: employeeCode,
        duration: computeInternshipDurationLabel(startDateYmd, endDateYmd),
      };

      const renderedTitle = renderInternshipTemplateVariables(
        template.titleText,
        variables,
      );
      const renderedContent = renderInternshipTemplateVariables(
        template.bodyTemplate,
        variables,
      );
      const nowIso = new Date().toISOString();

      const record: InternshipCertificateRecord = {
        id: certificateId,
        certificateId,
        internUid,
        internNameSnapshot: internName,
        departmentSnapshot: department,
        designationSnapshot: designation,
        shiftSnapshot,
        startDateSnapshot: startDateYmd,
        endDateSnapshot: endDateYmd,
        issueDate: issueDateYmd,
        issueYear,
        titleSnapshot: renderedTitle,
        renderedContentSnapshot: renderedContent,
        variablesSnapshot: variables,
        templateId: template.id,
        templateNameSnapshot: template.name,
        templateVersion: template.version,
        templateSnapshot: frozenTemplateSnapshot,
        verificationUrl,
        status: "valid",
        createdBy: {
          uid: actor.uid,
          name: actor.displayName,
          email: actor.email,
        },
        createdAt: nowIso,
        reissueHistory: [
          {
            action: "issued",
            byEmail: actor.email,
            byName: actor.displayName,
            at: nowIso,
            ...(isCorrection && input.correctionReason
              ? { note: `Correction replacement: ${input.correctionReason}` }
              : {}),
          },
        ],
        ...(isCorrection && input.targetCertificateId
          ? {
              replacedCertificateId: input.targetCertificateId,
              correctionReason: input.correctionReason?.trim(),
            }
          : {}),
      };

      // 2. All writes strictly after reads, using atomic .create() on certRef
      if (nextSeq !== null) {
        tx.set(counterRef, { value: nextSeq, year: issueYear }, { merge: true });
      }
      tx.create(certRef, stripUndefinedDeep(record));
      tx.update(empRef, {
        status: "Internship Completed",
        department,
        internshipStartDate: startDateYmd,
        internshipEndDate: endDateYmd,
        latestInternshipCertificateId: certificateId,
        updatedAt: FieldValue.serverTimestamp(),
      });

      if (oldSnap && oldSnap.exists) {
        const prevData = oldSnap.data() as InternshipCertificateRecord;
        const prevHistory: CertificateReissueLogEntry[] = Array.isArray(
          prevData.reissueHistory,
        )
          ? prevData.reissueHistory
          : [];
        tx.update(oldSnap.ref, {
          status: "superseded",
          replacedByCertificateId: certificateId,
          reissueHistory: [
            ...prevHistory,
            {
              action: "corrected",
              byEmail: actor.email,
              byName: actor.displayName,
              at: nowIso,
              note: input.correctionReason?.trim(),
              replacementCertificateId: certificateId,
            },
          ],
        });
      }

      return { record, alreadyIssued: false };
    });
  } catch (err) {
    if (err instanceof ApiAuthError) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("ALREADY_EXISTS") || (err as { code?: unknown })?.code === 6) {
      throw new ApiAuthError(409, DUPLICATE_CERTIFICATE_ID_MESSAGE);
    }
    throw err;
  }

  if (txOutcome.alreadyIssued) {
    return {
      record: txOutcome.record,
      alreadyIssued: true,
      usedLetterhead: letterhead.exists,
    };
  }

  const issuedRecord = txOutcome.record;

  // Render exact initial PDF & archive to Cloudinary asynchronously if signed credentials exist
  const { pdfBytes } = await generateInternshipLetterPdfBytes({
    template: issuedRecord.templateSnapshot,
    renderedTitle: issuedRecord.titleSnapshot,
    renderedBody: issuedRecord.renderedContentSnapshot,
    variables: issuedRecord.variablesSnapshot,
    verificationUrl: issuedRecord.verificationUrl,
    letterheadPdfBytes: letterhead.bytes,
    signatureImageBytes: sigBytes,
  });

  const pdfUrl = await maybeUploadPdfToCloudinary(
    issuedRecord.certificateId,
    pdfBytes,
  );
  if (pdfUrl) {
    await db
      .collection(INTERNSHIP_CERTIFICATES_COLLECTION)
      .doc(issuedRecord.certificateId)
      .update({ pdfUrl });
    issuedRecord.pdfUrl = pdfUrl;
  }

  await db.collection("audit_logs").add({
    actorId: actor.uid,
    actorName: actor.displayName,
    actorEmail: actor.email,
    action: isCorrection
      ? "internship_certificate.correct"
      : "internship_certificate.issue",
    module: "employees",
    resourceType: "internship_certificate",
    resourceId: issuedRecord.certificateId,
    resourceName: `${issuedRecord.internNameSnapshot} (${issuedRecord.certificateId})`,
    timestamp: FieldValue.serverTimestamp(),
  });

  return {
    record: issuedRecord,
    alreadyIssued: false,
    usedLetterhead: letterhead.exists,
  };
}

export async function renderExistingInternshipCertificatePdf(
  certificateId: string,
  actor?: { email: string; displayName: string; mode: "download" | "reissue" },
): Promise<{
  record: InternshipCertificateRecord;
  pdfBytes: Uint8Array;
  usedLetterhead: boolean;
}> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(503, "Vivexa Firebase Admin SDK is not configured.");
  }
  const db = getAdminDb();
  if (!db) throw new ApiAuthError(503, "Vivexa Firestore Admin unavailable.");

  const docRef = db
    .collection(INTERNSHIP_CERTIFICATES_COLLECTION)
    .doc(certificateId);
  const snap = await docRef.get();
  if (!snap.exists) {
    throw new ApiAuthError(404, "Internship certificate not found.");
  }

  const record = snap.data() as InternshipCertificateRecord;
  if (record.status === "deleted") {
    throw new ApiAuthError(
      410,
      "This certificate has been deleted and can no longer be downloaded.",
    );
  }
  const letterhead = await resolveLetterheadBytesForTemplate(
    record.templateSnapshot,
  );

  let sigBytes: Uint8Array | null = null;
  if (isSafeHttpsUrl(record.templateSnapshot?.signatureArea?.signatureImageUrl)) {
    try {
      const res = await fetch(
        record.templateSnapshot.signatureArea.signatureImageUrl!,
      );
      if (res.ok) sigBytes = new Uint8Array(await res.arrayBuffer());
    } catch {
      // ignore optional signature asset failure
    }
  }

  // Strictly render using the stored immutable snapshots (never current template or employee edits)
  const { pdfBytes } = await generateInternshipLetterPdfBytes({
    template: record.templateSnapshot,
    renderedTitle: record.titleSnapshot,
    renderedBody: record.renderedContentSnapshot,
    variables: record.variablesSnapshot,
    verificationUrl: record.verificationUrl,
    letterheadPdfBytes: letterhead.bytes,
    signatureImageBytes: sigBytes,
  });

  if (actor) {
    const logEntry: CertificateReissueLogEntry = {
      action: actor.mode === "reissue" ? "reissued" : "downloaded",
      byEmail: actor.email,
      byName: actor.displayName,
      at: new Date().toISOString(),
    };
    const nextHistory = [
      ...(Array.isArray(record.reissueHistory) ? record.reissueHistory : []),
      logEntry,
    ];
    await docRef.update({ reissueHistory: nextHistory });
    record.reissueHistory = nextHistory;
  }

  return { record, pdfBytes, usedLetterhead: letterhead.exists };
}

export async function deleteInternshipCertificate(
  certificateId: string,
  actor: { uid: string; email: string; displayName: string },
  reason?: string,
): Promise<InternshipCertificateRecord> {
  if (!isVivexaAdminConfigured()) {
    throw new ApiAuthError(503, "Vivexa Firebase Admin SDK is not configured.");
  }
  const db = getAdminDb();
  if (!db) throw new ApiAuthError(503, "Vivexa Firestore Admin unavailable.");

  const cleanId = decodeURIComponent(certificateId).trim().toUpperCase();
  if (!cleanId) {
    throw new ApiAuthError(400, "Certificate ID is required.");
  }

  const certRef = db
    .collection(INTERNSHIP_CERTIFICATES_COLLECTION)
    .doc(cleanId);
  const deletionNote =
    reason?.trim() || "Soft-deleted and invalidated by administrator";
  const nowIso = new Date().toISOString();

  const deletedRecord = await db.runTransaction(async (tx) => {
    const certSnap = await tx.get(certRef);
    if (!certSnap.exists) {
      throw new ApiAuthError(404, "Certificate not found.");
    }
    const existing = certSnap.data() as InternshipCertificateRecord;
    if (existing.status === "deleted") {
      throw new ApiAuthError(409, "This certificate has already been deleted.");
    }

    const empRef = existing.internUid
      ? db.collection(EMPLOYEES_COLLECTION).doc(existing.internUid)
      : null;
    const empSnap = empRef ? await tx.get(empRef) : null;

    const historyEntry: CertificateReissueLogEntry = {
      action: "deleted",
      byEmail: actor.email,
      byName: actor.displayName,
      at: nowIso,
      note: deletionNote,
    };
    const nextHistory = [
      ...(Array.isArray(existing.reissueHistory)
        ? existing.reissueHistory
        : []),
      historyEntry,
    ];
    const deletedBy = {
      uid: actor.uid,
      name: actor.displayName,
      email: actor.email,
    };

    // Soft-delete preserves the historical record & blocks Certificate ID reuse
    tx.update(certRef, {
      status: "deleted",
      deletedAt: nowIso,
      deletedBy,
      deletionReason: deletionNote,
      reissueHistory: nextHistory,
    });

    if (
      empRef &&
      empSnap &&
      empSnap.exists &&
      empSnap.data()?.latestInternshipCertificateId === cleanId
    ) {
      tx.update(empRef, {
        latestInternshipCertificateId: FieldValue.delete(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    return {
      ...existing,
      status: "deleted",
      deletedAt: nowIso,
      deletedBy,
      deletionReason: deletionNote,
      reissueHistory: nextHistory,
    } satisfies InternshipCertificateRecord;
  });

  await db.collection("audit_logs").add({
    actorId: actor.uid,
    actorName: actor.displayName,
    actorEmail: actor.email,
    action: "internship_certificate.delete",
    module: "employees",
    resourceType: "internship_certificate",
    resourceId: cleanId,
    resourceName: `${deletedRecord.internNameSnapshot} (${cleanId})`,
    details: {
      certificateId: cleanId,
      internUid: deletedRecord.internUid,
      deletedAt: nowIso,
      reason: deletionNote,
    },
    timestamp: FieldValue.serverTimestamp(),
  });

  return deletedRecord;
}
