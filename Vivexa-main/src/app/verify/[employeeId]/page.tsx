"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Award,
  BadgeCheck,
  Building2,
  Calendar,
  ExternalLink,
  GraduationCap,
  IdCard,
  ShieldAlert,
  ShieldX,
  User,
} from "lucide-react";
import { doc, getDoc } from "firebase/firestore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getEmployeeByEmployeeId } from "@/lib/firebase/employees";
import { getVitDb, isVitFirebaseConfigured } from "@/lib/vit/firebase";
import { formatReadableDateSafe } from "@/lib/date-validation";
import { formatDate } from "@/lib/utils";
import type {
  PublicEmployeeVerification,
  PublicInternshipVerification,
  PublicVerificationPayload,
  PublicVitCertificateVerification,
} from "@/lib/public-verify-server";

type VerifyState =
  | { status: "loading" }
  | { status: "success"; payload: PublicVerificationPayload }
  | { status: "not_found" }
  | { status: "error"; message: string };

function toPublicEmployee(data: {
  employeeId: string;
  name: string;
  designation: string;
  employeeType: "Employee" | "Intern";
  profilePhoto: string;
  joinedDate: string;
  status: "Active" | "Inactive" | "Internship Completed";
}): PublicEmployeeVerification {
  return {
    kind: "employee",
    employeeId: data.employeeId,
    name: data.name,
    designation: data.designation,
    employeeType: data.employeeType,
    profilePhoto: data.profilePhoto,
    joinedDate: data.joinedDate,
    status: data.status === "Inactive" ? "Inactive" : "Active",
  };
}

export default function VerifyPage() {
  const params = useParams<{ employeeId: string }>();
  const [state, setState] = useState<VerifyState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const id = decodeURIComponent(params.employeeId || "").trim();
      if (!id) {
        setState({ status: "not_found" });
        return;
      }

      try {
        const response = await fetch(`/api/verify/${encodeURIComponent(id)}`);
        if (response.ok) {
          const raw = (await response.json()) as PublicVerificationPayload & {
            kind?: string;
          };
          const payload: PublicVerificationPayload = raw.kind
            ? raw
            : { ...(raw as PublicEmployeeVerification), kind: "employee" };
          if (!cancelled) setState({ status: "success", payload });
          return;
        }

        if (response.status === 404) {
          if (!cancelled) setState({ status: "not_found" });
          return;
        }

        if (response.status === 429) {
          if (!cancelled) {
            setState({
              status: "error",
              message: "Too many verification attempts. Please try again in a minute.",
            });
          }
          return;
        }

        if (response.status === 503) {
          const upper = id.toUpperCase();
          if (upper.startsWith("VIT-") && isVitFirebaseConfigured()) {
            const db = getVitDb();
            const certSnap = await getDoc(doc(db, "certificates", upper));
            if (certSnap.exists()) {
              const cert = certSnap.data() as Record<string, unknown>;
              let studentDob: string | null = null;
              const sid = String(cert.studentId || "").trim();
              if (sid) {
                const sSnap = await getDoc(doc(db, "students", sid)).catch(() => null);
                if (sSnap?.exists()) {
                  const sData = sSnap.data() as Record<string, unknown>;
                  if (typeof sData.dob === "string" && sData.dob.trim()) {
                    studentDob = sData.dob.trim();
                  }
                }
              }
              const statusText = String(cert.status || "Verified");
              if (!cancelled) {
                setState({
                  status: "success",
                  payload: {
                    kind: "vit_certificate",
                    valid: statusText.toLowerCase() !== "revoked",
                    status: statusText,
                    certificateId: String(cert.certificateId || upper),
                    studentName: String(cert.studentName || ""),
                    studentDob,
                    studentDobFormatted: studentDob
                      ? formatReadableDateSafe(studentDob)
                      : null,
                    course: String(cert.course || cert.courseName || ""),
                    duration: String(cert.duration || ""),
                    grade: String(cert.grade || ""),
                    completionDate: String(cert.completionDate || cert.issueDate || ""),
                    issueDate: String(cert.issueDate || ""),
                    instituteName: String(
                      cert.instituteName || "Vivexa Institute of Technology",
                    ),
                    certificateImage: String(cert.certificateImage || ""),
                    certificatePdf: String(cert.certificatePdf || ""),
                  },
                });
              }
              return;
            }
          }

          if (!upper.startsWith("VTX-INT-") && !upper.startsWith("VIT-")) {
            const employee = await getEmployeeByEmployeeId(id);
            if (!employee) {
              if (!cancelled) setState({ status: "not_found" });
              return;
            }
            if (!cancelled) {
              setState({
                status: "success",
                payload: toPublicEmployee(employee),
              });
            }
            return;
          }
        }

        if (!cancelled) {
          setState({
            status: "error",
            message: "Verification failed. Please try again later.",
          });
        }
      } catch {
        if (!cancelled) {
          setState({
            status: "error",
            message: "Verification failed. Please try again later.",
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [params.employeeId]);

  const subtitle =
    state.status === "success"
      ? state.payload.kind === "internship_certificate"
        ? "Internship Completion Certificate Verification"
        : state.payload.kind === "vit_certificate"
          ? "Course Certificate Verification"
          : "Employee Verification"
      : "Official Credential Verification";

  return (
    <div className="surface-grid min-h-screen px-4 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-10 text-center">
          <Link href="/verify" className="font-display text-3xl font-semibold tracking-tight hover:opacity-80">
            Vivexa
          </Link>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>

        {state.status === "loading" ? <VerifySkeleton /> : null}

        {state.status === "success" && state.payload.kind === "employee" ? (
          <VerifiedEmployeeCard employee={state.payload} />
        ) : null}

        {state.status === "success" &&
        state.payload.kind === "internship_certificate" ? (
          <VerifiedInternshipCard cert={state.payload} />
        ) : null}

        {state.status === "success" && state.payload.kind === "vit_certificate" ? (
          <VerifiedVitCertificateCard cert={state.payload} />
        ) : null}

        {state.status === "not_found" ? (
          <ErrorCard
            icon={ShieldX}
            title="Credential Not Found"
            description="We couldn’t find a matching employee record or certificate with this ID. The link may be invalid or outdated."
          />
        ) : null}

        {state.status === "error" ? (
          <ErrorCard
            icon={ShieldAlert}
            title="Verification Unavailable"
            description={state.message}
          />
        ) : null}
      </div>
    </div>
  );
}

function VerifiedInternshipCard({ cert }: { cert: PublicInternshipVerification }) {
  const isValid = cert.status === "valid";
  const isSuperseded = cert.status === "superseded";
  const isDeleted = cert.status === "deleted";

  if (isDeleted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <Card className="overflow-hidden shadow-lift">
          <div className="bg-gradient-to-br from-red-50 via-white to-slate-50 px-6 pb-4 pt-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-500/30">
              <ShieldX className="h-9 w-9" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-foreground">
              This certificate is no longer valid.
            </h1>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <Award className="h-4 w-4 text-muted-foreground" />
              {cert.instituteOrCompany} ·{" "}
              <span className="font-mono font-semibold text-foreground">
                {cert.certificateId}
              </span>
            </p>
          </div>

          <CardContent className="space-y-4 px-6 pb-8 pt-6">
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-900">
              This certificate record has been removed/invalidated and cannot be verified as an active credential.
            </div>
            <div className="grid gap-3 rounded-2xl bg-muted/60 p-4">
              <InfoRow
                icon={IdCard}
                label="Certificate ID"
                value={cert.certificateId}
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant="destructive">No Longer Valid</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <Card className="overflow-hidden shadow-lift">
        <div
          className={`px-6 pb-4 pt-8 text-center ${
            isValid
              ? "bg-gradient-to-br from-emerald-50 via-white to-slate-50"
              : isSuperseded
                ? "bg-gradient-to-br from-amber-50 via-white to-slate-50"
                : "bg-gradient-to-br from-red-50 via-white to-slate-50"
          }`}
        >
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg ${
              isValid
                ? "bg-emerald-500 shadow-emerald-500/30"
                : isSuperseded
                  ? "bg-amber-500 shadow-amber-500/30"
                  : "bg-red-500 shadow-red-500/30"
            }`}
          >
            {isValid ? (
              <BadgeCheck className="h-9 w-9" />
            ) : (
              <ShieldAlert className="h-9 w-9" />
            )}
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight">
            {isValid
              ? "Verified Internship Certificate"
              : isSuperseded
                ? "Superseded Certificate Record"
                : "Certificate Revoked"}
          </h1>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <Award className="h-4 w-4 text-teal-700" />
            {cert.instituteOrCompany} ·{" "}
            <span className="font-mono font-semibold text-foreground">
              {cert.certificateId}
            </span>
          </p>
        </div>

        <CardContent className="space-y-5 px-6 pb-8 pt-6">
          {isSuperseded && cert.replacedByCertificateId ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              This certificate was replaced by a corrected record:{" "}
              <Link
                href={`/verify/${cert.replacedByCertificateId}`}
                className="font-mono font-semibold underline"
              >
                {cert.replacedByCertificateId}
              </Link>
            </div>
          ) : null}

          <div className="flex flex-col items-center text-center">
            <Avatar className="h-24 w-24 rounded-2xl ring-4 ring-white shadow-soft bg-muted">
              <AvatarImage
                src={cert.internPhoto || undefined}
                alt={cert.internName}
                className="rounded-2xl object-cover"
              />
              <AvatarFallback className="rounded-2xl text-xl font-semibold">
                {cert.internName ? (
                  cert.internName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()
                ) : (
                  <User className="h-8 w-8 text-muted-foreground" />
                )}
              </AvatarFallback>
            </Avatar>
            <h2 className="mt-4 font-display text-2xl font-semibold text-foreground">
              {cert.internName}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{cert.designation}</p>
          </div>

          <div className="grid gap-3 rounded-2xl bg-muted/60 p-4">
            <InfoRow
              icon={IdCard}
              label="Certificate ID"
              value={cert.certificateId}
            />
            <InfoRow
              icon={Building2}
              label="Department"
              value={cert.department}
            />
            <InfoRow
              icon={Calendar}
              label="Internship Start Date"
              value={formatReadableDateSafe(cert.startDate)}
            />
            <InfoRow
              icon={Calendar}
              label="Internship End Date"
              value={formatReadableDateSafe(cert.endDate)}
            />
            <InfoRow
              icon={Calendar}
              label="Issue Date"
              value={formatReadableDateSafe(cert.issueDate)}
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">Status</span>
              <Badge
                variant={
                  isValid ? "success" : isSuperseded ? "warning" : "destructive"
                }
              >
                {isValid
                  ? "Valid Authentic"
                  : isSuperseded
                    ? "Superseded"
                    : "Revoked"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function VerifiedVitCertificateCard({
  cert,
}: {
  cert: PublicVitCertificateVerification;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <Card className="overflow-hidden shadow-lift">
        <div
          className={`px-6 pb-4 pt-8 text-center ${
            cert.valid
              ? "bg-gradient-to-br from-[#EDE7FF]/70 via-white to-slate-50"
              : "bg-gradient-to-br from-red-50 via-white to-slate-50"
          }`}
        >
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg ${
              cert.valid
                ? "bg-[#6C3CE9] shadow-[#6C3CE9]/30"
                : "bg-red-500 shadow-red-500/30"
            }`}
          >
            {cert.valid ? (
              <BadgeCheck className="h-9 w-9" />
            ) : (
              <ShieldAlert className="h-9 w-9" />
            )}
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight">
            {cert.valid ? "Verified VIT Certificate" : "Revoked Certificate"}
          </h1>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#6C3CE9]">
            <GraduationCap className="h-4 w-4" />
            {cert.instituteName}
          </p>
        </div>

        <CardContent className="space-y-5 px-6 pb-8 pt-6">
          <div className="text-center">
            <h2 className="font-display text-2xl font-semibold text-foreground">
              {cert.studentName}
            </h2>
            <p className="mt-1 text-sm font-medium text-[#6C3CE9]">
              {cert.course}
            </p>
          </div>

          <div className="grid gap-3 rounded-2xl bg-muted/60 p-4">
            <InfoRow
              icon={IdCard}
              label="Certificate ID"
              value={cert.certificateId}
            />
            <InfoRow
              icon={User}
              label="Date of Birth"
              value={
                cert.studentDobFormatted ||
                (cert.studentDob ? formatReadableDateSafe(cert.studentDob) : "Not recorded")
              }
            />
            <InfoRow
              icon={Award}
              label="Grade & Duration"
              value={[cert.grade, cert.duration].filter(Boolean).join(" · ") || "—"}
            />
            <InfoRow
              icon={Calendar}
              label="Completion Date"
              value={cert.completionDate || cert.issueDate || "—"}
            />
            <InfoRow
              icon={Calendar}
              label="Issue Date"
              value={cert.issueDate || "—"}
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">Status</span>
              <Badge variant={cert.valid ? "success" : "destructive"}>
                {cert.status}
              </Badge>
            </div>
          </div>

          {cert.certificateImage ? (
            <div className="space-y-2">
              <div className="overflow-hidden rounded-xl border border-border bg-slate-50">
                <img
                  src={cert.certificateImage}
                  alt={`Certificate ${cert.certificateId}`}
                  className="w-full h-auto object-contain"
                />
              </div>
              <a
                href={cert.certificateImage}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6C3CE9] hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Full Certificate Image
              </a>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function VerifiedEmployeeCard({
  employee,
}: {
  employee: PublicEmployeeVerification;
}) {
  const heading =
    employee.employeeType === "Intern"
      ? "Verified Intern of Vivexa"
      : "Verified Employee of Vivexa";

  const statusLabel =
    employee.status === "Active" ? "Active" : "No Longer Working";

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <Card className="overflow-hidden shadow-lift">
        <div className="bg-gradient-to-br from-emerald-50 via-white to-slate-50 px-6 pb-2 pt-8 text-center">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, type: "spring", stiffness: 260, damping: 18 }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"
          >
            <BadgeCheck className="h-9 w-9" />
          </motion.div>
          <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight">
            {heading}
          </h1>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
            <BadgeCheck className="h-4 w-4" />
            Verified by Vivexa
          </p>
        </div>

        <CardContent className="space-y-6 px-6 pb-8 pt-6">
          <div className="flex flex-col items-center text-center">
            <Avatar className="h-24 w-24 rounded-2xl ring-4 ring-white shadow-soft">
              <AvatarImage
                src={employee.profilePhoto}
                alt={employee.name}
                className="rounded-2xl"
              />
              <AvatarFallback className="rounded-2xl text-xl">
                {employee.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <h2 className="mt-4 font-display text-xl font-semibold">
              {employee.name}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {employee.designation}
            </p>
          </div>

          <div className="grid gap-3 rounded-2xl bg-muted/60 p-4">
            <InfoRow
              icon={IdCard}
              label="Employee ID"
              value={employee.employeeId}
            />
            <InfoRow
              icon={Building2}
              label="Employee Type"
              value={employee.employeeType}
            />
            <InfoRow
              icon={Calendar}
              label="Joined Date"
              value={formatDate(employee.joinedDate)}
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">Status</span>
              <Badge
                variant={employee.status === "Active" ? "success" : "warning"}
              >
                {statusLabel}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof IdCard;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="h-4 w-4 shrink-0" />
        {label}
      </span>
      <span className="text-sm font-medium text-right">{value}</span>
    </div>
  );
}

function ErrorCard({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof ShieldX;
  title: string;
  description: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Card className="shadow-lift">
        <CardContent className="flex flex-col items-center px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Icon className="h-8 w-8" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight">
            {title}
          </h1>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            {description}
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function VerifySkeleton() {
  return (
    <Card className="shadow-lift">
      <CardContent className="space-y-6 px-6 py-10">
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="h-16 w-16 rounded-full" />
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-36" />
        </div>
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="h-24 w-24 rounded-2xl" />
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-36 w-full rounded-2xl" />
      </CardContent>
    </Card>
  );
}
