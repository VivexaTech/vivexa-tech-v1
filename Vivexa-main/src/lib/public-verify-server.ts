import { getAdminDb as getVivexaAdminDb, isVivexaAdminConfigured } from "@/lib/firebase/admin";
import { getAdminDb as getVitAdminDb, isAdminConfigured as isVitAdminConfigured } from "@/lib/vit/firebaseAdmin";
import { EMPLOYEES_COLLECTION } from "@/lib/constants";
import { INTERNSHIP_CERTIFICATES_COLLECTION } from "@/lib/unified-constants";
import { formatReadableDateSafe } from "@/lib/date-validation";
import type { PublicEmployee } from "@/types/employee";
import type { InternshipCertificateRecord } from "@/types/internship-certificate";

export type PublicEmployeeVerification = PublicEmployee & {
  kind: "employee";
};

export type PublicInternshipVerification = {
  kind: "internship_certificate";
  valid: boolean;
  status: "valid" | "revoked" | "superseded" | "deleted";
  certificateId: string;
  internName: string;
  internPhoto?: string;
  department: string;
  designation: string;
  startDate: string;
  endDate: string;
  issueDate: string;
  instituteOrCompany: string;
  replacedByCertificateId?: string;
};

function sanitizePublicPhotoUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? trimmed : "";
  } catch {
    return "";
  }
}

export type PublicVitCertificateVerification = {
  kind: "vit_certificate";
  valid: boolean;
  status: string;
  certificateId: string;
  studentName: string;
  studentDob: string | null;
  studentDobFormatted: string | null;
  course: string;
  duration: string;
  grade: string;
  completionDate: string;
  issueDate: string;
  instituteName: string;
  certificateImage: string;
  certificatePdf: string;
};

export type PublicVerificationPayload =
  | PublicEmployeeVerification
  | PublicInternshipVerification
  | PublicVitCertificateVerification;

export async function lookupVitCertificatePublic(certificateId: string): Promise<{
  status: 200 | 404 | 503;
  data?: PublicVitCertificateVerification;
  error?: string;
}> {
  if (!isVitAdminConfigured()) {
    return {
      status: 503,
      error: "VIT Firebase Admin SDK is not configured.",
    };
  }

  const db = getVitAdminDb();
  const cleanId = certificateId.trim().toUpperCase();
  const snap = await db.collection("certificates").doc(cleanId).get();
  if (!snap.exists) {
    // Case fallback for custom non-uppercase cert IDs
    const exactSnap =
      cleanId !== certificateId.trim()
        ? await db.collection("certificates").doc(certificateId.trim()).get()
        : null;
    if (!exactSnap || !exactSnap.exists) {
      return { status: 404, error: "not_found" };
    }
    return buildVitResponse(db, exactSnap.id, exactSnap.data()!);
  }

  return buildVitResponse(db, snap.id, snap.data()!);
}

async function buildVitResponse(
  vitDb: FirebaseFirestore.Firestore,
  docId: string,
  cert: Record<string, unknown>,
): Promise<{ status: 200; data: PublicVitCertificateVerification }> {
  let studentDob: string | null = null;
  const studentId = String(cert.studentId || "").trim();
  if (studentId) {
    const studentSnap = await vitDb.collection("students").doc(studentId).get();
    if (studentSnap.exists) {
      const sData = studentSnap.data() as Record<string, unknown>;
      if (typeof sData.dob === "string" && sData.dob.trim()) {
        studentDob = sData.dob.trim();
      }
    }
  }

  const statusText = String(cert.status || "Verified");
  const isRevoked =
    statusText.toLowerCase() === "revoked" ||
    statusText.toLowerCase() === "cancelled";

  return {
    status: 200,
    data: {
      kind: "vit_certificate",
      valid: !isRevoked,
      status: statusText,
      certificateId: String(cert.certificateId || docId),
      studentName: String(cert.studentName || ""),
      studentDob,
      studentDobFormatted: studentDob ? formatReadableDateSafe(studentDob) : null,
      course: String(cert.course || cert.courseName || ""),
      duration: String(cert.duration || ""),
      grade: String(cert.grade || ""),
      completionDate: String(cert.completionDate || cert.issueDate || ""),
      issueDate: String(cert.issueDate || ""),
      instituteName: String(cert.instituteName || "Vivexa Institute of Technology"),
      certificateImage: String(cert.certificateImage || ""),
      certificatePdf: String(cert.certificatePdf || ""),
    },
  };
}

export async function lookupInternshipCertificatePublic(
  certificateId: string,
): Promise<{
  status: 200 | 404 | 503;
  data?: PublicInternshipVerification;
  error?: string;
}> {
  if (!isVivexaAdminConfigured()) {
    return { status: 503, error: "Vivexa Firebase Admin SDK is not configured." };
  }
  const db = getVivexaAdminDb();
  if (!db) {
    return { status: 503, error: "Vivexa Firestore Admin unavailable." };
  }

  const cleanId = certificateId.trim().toUpperCase();
  let snap = await db
    .collection(INTERNSHIP_CERTIFICATES_COLLECTION)
    .doc(cleanId)
    .get();
  if (!snap.exists && cleanId !== certificateId.trim()) {
    snap = await db
      .collection(INTERNSHIP_CERTIFICATES_COLLECTION)
      .doc(certificateId.trim())
      .get();
  }
  if (!snap.exists) {
    return { status: 404, error: "not_found" };
  }

  const data = snap.data() as InternshipCertificateRecord;
  if (data.status === "deleted") {
    return {
      status: 200,
      data: {
        kind: "internship_certificate",
        valid: false,
        status: "deleted",
        certificateId: data.certificateId,
        internName: "",
        department: "",
        designation: "",
        startDate: "",
        endDate: "",
        issueDate: "",
        instituteOrCompany: "Vivexa Tech",
      },
    };
  }

  let internPhoto = "";
  if (data.internUid) {
    const empSnap = await db
      .collection(EMPLOYEES_COLLECTION)
      .doc(String(data.internUid).trim())
      .get();
    if (empSnap.exists) {
      const empData = empSnap.data() as Record<string, unknown>;
      // Fetch only the public profile photo; do not expose private employee fields
      internPhoto = sanitizePublicPhotoUrl(empData.profilePhoto);
    }
  }

  return {
    status: 200,
    data: {
      kind: "internship_certificate",
      valid: data.status === "valid",
      status: data.status,
      certificateId: data.certificateId,
      internName: data.internNameSnapshot,
      ...(internPhoto ? { internPhoto } : {}),
      department: data.departmentSnapshot,
      designation: data.designationSnapshot,
      startDate: data.startDateSnapshot,
      endDate: data.endDateSnapshot,
      issueDate: data.issueDate,
      instituteOrCompany: "Vivexa Tech",
      replacedByCertificateId: data.replacedByCertificateId,
    },
  };
}

export async function resolvePublicVerificationById(rawId: string): Promise<{
  status: 200 | 404 | 503 | 400;
  data?: PublicVerificationPayload;
  error?: string;
}> {
  const clean = rawId.trim();
  if (!clean) {
    return { status: 400, error: "Invalid verification ID." };
  }
  const upper = clean.toUpperCase();

  if (upper.startsWith("VTX-INT-")) {
    return lookupInternshipCertificatePublic(upper);
  }

  if (upper.startsWith("VIT-")) {
    return lookupVitCertificatePublic(upper);
  }

  if (!isVivexaAdminConfigured()) {
    // Still try VIT in case ID belongs to VIT without prefix
    if (isVitAdminConfigured()) {
      const vitAttempt = await lookupVitCertificatePublic(clean);
      if (vitAttempt.status === 200) return vitAttempt;
    }
    return { status: 503, error: "admin_not_configured" };
  }

  const db = getVivexaAdminDb();
  if (!db) {
    return { status: 503, error: "admin_not_configured" };
  }

  // Custom internship Certificate IDs (not prefixed with VTX-INT-) also resolve cleanly
  const certAttempt = await lookupInternshipCertificatePublic(upper);
  if (certAttempt.status === 200) {
    return certAttempt;
  }

  const empSnap = await db.collection(EMPLOYEES_COLLECTION).doc(clean).get();
  if (empSnap.exists) {
    const data = empSnap.data()!;
    const joinedDate =
      typeof data.joinedDate === "string"
        ? data.joinedDate
        : data.joinedDate?.toDate?.()?.toISOString?.() ?? "";

    return {
      status: 200,
      data: {
        kind: "employee",
        employeeId: String(data.employeeId ?? clean),
        name: String(data.name ?? ""),
        designation: String(data.designation ?? ""),
        employeeType: data.employeeType === "Intern" ? "Intern" : "Employee",
        profilePhoto: sanitizePublicPhotoUrl(data.profilePhoto),
        joinedDate,
        status: data.status === "Inactive" ? "Inactive" : "Active",
      },
    };
  }

  if (isVitAdminConfigured()) {
    const vitAttempt = await lookupVitCertificatePublic(clean);
    if (vitAttempt.status === 200) return vitAttempt;
  }

  return { status: 404, error: "not_found" };
}
