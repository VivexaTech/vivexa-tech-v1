import { getAnyFirebaseIdToken } from "@/lib/unified-session-client";
import { INTERNSHIP_LETTERHEAD_PUBLIC_PATH } from "@/lib/unified-constants";
import type {
  InternshipCertificateRecord,
  InternshipLetterTemplate,
} from "@/types/internship-certificate";

export function decodeBase64PdfBytes(base64?: string | null): Uint8Array | null {
  if (!base64 || !base64.trim()) return null;
  try {
    const binary = atob(base64.trim());
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    if (
      bytes.byteLength >= 5 &&
      String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-"
    ) {
      return bytes;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchOfficialDefaultLetterheadBytes(): Promise<Uint8Array | null> {
  try {
    const res = await fetch(
      `${INTERNSHIP_LETTERHEAD_PUBLIC_PATH}?v=${Date.now()}`,
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (
      bytes.byteLength >= 5 &&
      String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-"
    ) {
      return bytes;
    }
    return null;
  } catch {
    return null;
  }
}

export async function resolveClientTemplateLetterheadBytes(
  template: Partial<InternshipLetterTemplate>,
  fallbackOfficialBytes?: Uint8Array | null,
): Promise<Uint8Array | null> {
  const embedded = decodeBase64PdfBytes(template.letterheadPdfBase64);
  if (embedded) return embedded;

  if (template.letterheadUrl && template.id) {
    try {
      const token = await getAnyFirebaseIdToken();
      if (token) {
        const res = await fetch(
          `/api/vivexa/internship-templates/${encodeURIComponent(template.id)}/letterhead`,
          {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          },
        );
        if (res.ok) {
          const bytes = new Uint8Array(await res.arrayBuffer());
          if (
            bytes.byteLength >= 5 &&
            String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-"
          ) {
            return bytes;
          }
        }
      }
    } catch {
      // Fallback cleanly to official letterhead
    }
  }

  if (fallbackOfficialBytes) return fallbackOfficialBytes;
  return fetchOfficialDefaultLetterheadBytes();
}

export async function fetchInternshipTemplates(): Promise<{
  templates: InternshipLetterTemplate[];
  defaultTemplateId: string;
  letterheadExists: boolean;
}> {
  const token = await getAnyFirebaseIdToken();
  if (!token) {
    throw new Error("Authentication required to load templates.");
  }
  const res = await fetch("/api/vivexa/internship-templates", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to load internship letter templates.");
  }
  return {
    templates: Array.isArray(data.templates) ? data.templates : [],
    defaultTemplateId: data.defaultTemplateId || data.template?.id || "default",
    letterheadExists: Boolean(data.letterheadExists),
  };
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
  const token = await getAnyFirebaseIdToken();
  if (!token) {
    throw new Error("Authentication required to check Certificate ID availability.");
  }

  const qs = new URLSearchParams();
  if (params.issueDate) qs.set("issueDate", params.issueDate);
  if (params.certificateId !== undefined) {
    qs.set("certificateId", params.certificateId);
  }

  const res = await fetch(
    `/api/vivexa/internship-certificates/issue?${qs.toString()}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to check Certificate ID availability.");
  }
  return data;
}

export async function triggerInternshipCertificateIssue(payload: {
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
}): Promise<{
  record: InternshipCertificateRecord;
  alreadyIssued: boolean;
  usedLetterhead: boolean;
}> {
  const token = await getAnyFirebaseIdToken();
  if (!token) {
    throw new Error("Authentication required to issue internship letter.");
  }

  const res = await fetch("/api/vivexa/internship-certificates/issue", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to generate internship letter.");
  }

  return data as {
    record: InternshipCertificateRecord;
    alreadyIssued: boolean;
    usedLetterhead: boolean;
  };
}

export async function downloadInternshipCertificatePdf(
  certificateId: string,
  mode: "download" | "reissue" = "download",
): Promise<{ usedLetterhead: boolean }> {
  const token = await getAnyFirebaseIdToken();
  if (!token) {
    throw new Error("Authentication required to download certificate PDF.");
  }

  const res = await fetch(
    `/api/vivexa/internship-certificates/${encodeURIComponent(certificateId)}/download?mode=${mode}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to download PDF.");
  }

  const usedLetterhead = res.headers.get("X-Letterhead-Applied") === "true";
  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = `${certificateId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(blobUrl);

  return { usedLetterhead };
}
