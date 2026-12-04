"use client";

import { useState, useRef, useEffect } from "react";
import PageTransition from "@/components/admin/PageTransition";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import {
  UploadCloud,
  Search,
  CheckCircle,
  AlertTriangle,
  X,
  Loader2,
} from "lucide-react";
import html2canvas from "html2canvas-pro";
import { QRCodeSVG } from "qrcode.react";
import {
  collection,
  query,
  where,
  getDocs,
  getDoc,
  doc,
} from "firebase/firestore";
import { getVitDb } from "@/lib/vit/firebase";
import { generateCertificateId } from "@/lib/vit/firebaseUtils";
import { getAppUrl } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { btnPrimary, inputClass, labelClass } from "@/lib/vit/theme";
import { checkCertificateEligibility, type CertificateEligibility } from "@/lib/vit/certificateEligibility";
import { issueCertificate, studentHasCertificate } from "@/lib/vit/certificateService";
import { useAuth } from "@/context/vit/AuthContext";
import { logAudit } from "@/lib/vit/auditService";
import { DEFAULT_SETTINGS, subscribeToSettings } from "@/lib/vit/settingsService";
import { useToast } from "@/context/vit/ToastContext";
import type { InstituteSettings } from "@/types/erp";

const CERT_CLASSES = new Set([
  "cert-layer",
  "cert-bg",
  "student-name",
  "course-name",
  "text-small",
  "duration",
  "date",
  "id-num",
  "grade",
  "qr-code",
  "authorized-sign",
  "authorized-sign-label",
]);

function stripTailwindFromClone(root: Element) {
  if (!(root instanceof HTMLElement)) return;
  const kept = [...root.classList].filter((c) => CERT_CLASSES.has(c));
  root.className = kept.join(" ");
  root.childNodes.forEach((child) => {
    if (child instanceof Element) stripTailwindFromClone(child);
  });
}

type FetchedStudent = {
  id: string;
  fullName?: string;
  course?: string;
  courseDuration?: string;
  courseId?: string;
  enrolledCourse?: { courseId?: string };
  [key: string]: unknown;
};

function toISODate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatCertDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "";
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function defaultCertData() {
  const dateISO = toISODate();
  return {
    name: "Student Name",
    course: "Course Name",
    id: "VIT-2026-001",
    grade: "",
    duration: "6 Months",
    date: formatCertDate(dateISO),
    dateISO,
    url: "https://vit.vivexatech.in/verify",
  };
}

export default function CertificateGeneratorPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();
  const certRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingState, setProcessingState] = useState("");
  const [scale, setScale] = useState(1);

  const [studentIdInput, setStudentIdInput] = useState("");
  const [fetchingStudent, setFetchingStudent] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [fetchedStudent, setFetchedStudent] = useState<FetchedStudent | null>(null);
  const [eligibility, setEligibility] = useState<CertificateEligibility | null>(null);
  const [confirmOverrideOpen, setConfirmOverrideOpen] = useState(false);
  const [instituteSettings, setInstituteSettings] = useState<InstituteSettings>(DEFAULT_SETTINGS);

  const [certData, setCertData] = useState(defaultCertData);

  useEffect(() => {
    return subscribeToSettings(setInstituteSettings);
  }, []);

  useEffect(() => {
    const updateScale = () => {
      if (containerRef.current) {
        const { width } = containerRef.current.getBoundingClientRect();
        setScale(width / 3508);
      }
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  const handleFetchStudent = async () => {
    if (!studentIdInput.trim()) return;
    setFetchingStudent(true);
    setFetchError("");

    try {
      const sid = studentIdInput.trim();
      let student: FetchedStudent | null = null;

      const studentSnap = await getDoc(doc(getVitDb(), "students", sid));
      if (studentSnap.exists()) {
        student = { id: studentSnap.id, ...studentSnap.data() } as FetchedStudent;
      } else {
        const q = query(collection(getVitDb(), "admissions"), where("studentId", "==", sid));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
          setFetchError("Student ID not found in database.");
          setFetchingStudent(false);
          return;
        }
        student = { id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() } as FetchedStudent;
      }

      const elig = await checkCertificateEligibility(sid);
      const alreadyIssued = await studentHasCertificate(sid, String(student.course || ""));
      if (alreadyIssued) {
        setFetchError("A certificate already exists for this student and course.");
        setFetchingStudent(false);
        return;
      }
      setEligibility(elig);

      const newCertId = await generateCertificateId();

      setFetchedStudent(student);

      const existingCompletionRaw = String(
        student.completionDateISO ||
          student.completionDate ||
          (student.enrolledCourse as Record<string, unknown> | undefined)?.completionDate ||
          (student.enrolledCourse as Record<string, unknown> | undefined)?.completedAt ||
          "",
      ).trim();
      const dateISO = /^\d{4}-\d{2}-\d{2}/.test(existingCompletionRaw)
        ? existingCompletionRaw.slice(0, 10)
        : toISODate();
      setCertData({
        name: String(student.fullName || ""),
        course: String(student.course || ""),
        id: newCertId,
        grade: "",
        duration: String(student.courseDuration || "6 Months"),
        date: formatCertDate(dateISO),
        dateISO,
        url: `${getAppUrl()}/verify/${newCertId}`,
      });
    } catch (error) {
      console.error("Error fetching data:", error);
      setFetchError("Error fetching student details");
    } finally {
      setFetchingStudent(false);
    }
  };

  const captureCertificate = async () => {
    setProcessingState("Generating high-res image...");
    const certElement = certRef.current;
    if (!certElement) throw new Error("Certificate container not found");

    const printContainer = document.createElement("div");
    printContainer.style.position = "fixed";
    printContainer.style.top = "0px";
    printContainer.style.left = "0px";
    printContainer.style.zIndex = "-9999";
    printContainer.style.opacity = "0";
    printContainer.style.pointerEvents = "none";
    printContainer.style.width = "3508px";
    printContainer.style.height = "2480px";

    const clone = certElement.cloneNode(true) as HTMLDivElement;
    stripTailwindFromClone(clone);
    clone.style.transform = "none";
    clone.style.margin = "0";
    clone.style.padding = "0";
    clone.style.boxShadow = "none";

    printContainer.appendChild(clone);
    document.body.appendChild(printContainer);

    await document.fonts.ready;
    await new Promise((resolve) => setTimeout(resolve, 300));

    try {
      return await html2canvas(clone, {
        scale: 1,
        width: 3508,
        height: 2480,
        useCORS: true,
        backgroundColor: "#ffffff",
        windowWidth: 3508,
        windowHeight: 2480,
        scrollX: 0,
        scrollY: 0,
        logging: false,
      });
    } catch (error) {
      console.error("Capture error:", error);
      throw error;
    } finally {
      if (document.body.contains(printContainer)) {
        document.body.removeChild(printContainer);
      }
    }
  };

  const uploadToCloudinary = (
    file: Blob,
    resourceType: "image" | "raw",
  ): Promise<string> => {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !preset) {
      return Promise.reject(
        new Error("Cloudinary is not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET in .env.local.")
      );
    }
    return new Promise((resolve, reject) => {
      setProcessingState(`Uploading to Cloudinary...`);
      setUploadProgress(0);

      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", preset);

      const xhr = new XMLHttpRequest();
      xhr.open(
        "POST",
        `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      );

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percentComplete = Math.round(
            (event.loaded / event.total) * 100,
          );
          setUploadProgress(percentComplete);
        }
      };

      xhr.onload = () => {
        if (xhr.status === 200) {
          const response = JSON.parse(xhr.responseText) as { secure_url: string };
          resolve(response.secure_url);
        } else {
          reject(new Error(`Cloudinary upload failed (${xhr.status}): ${xhr.responseText || "Unknown error"}`));
        }
      };

      xhr.onerror = () => reject(new Error("Network Error"));
      xhr.send(formData);
    });
  };

  const saveToFirebase = async (imageUrl: string, pdfUrl: string) => {
    setProcessingState("Saving to database...");
    await issueCertificate({
      certificateId: certData.id,
      studentId: studentIdInput.trim(),
      studentName: certData.name,
      course: certData.course,
      courseId: String(fetchedStudent?.enrolledCourse?.courseId || fetchedStudent?.courseId || ""),
      issueDate: certData.date,
      issueDateISO: certData.dateISO,
      completionDate: certData.date,
      completionDateISO: certData.dateISO,
      duration: certData.duration,
      grade: certData.grade,
      certificateImage: imageUrl,
      certificatePdf: pdfUrl,
      verifyUrl: certData.url,
      overrideWarnings: eligibility?.warnings?.length ? eligibility.warnings : undefined,
    });
    await logAudit(user, "certificate_issued", {
      resource: "certificate",
      resourceId: certData.id,
      details: `${certData.name} — ${certData.course}${eligibility?.warnings?.length ? ` (Warnings overridden: ${eligibility.warnings.length})` : ""}`,
    });
  };

  const executeCertificateUpload = async () => {
    setIsProcessing(true);
    try {
      const canvas = await captureCertificate();
      const blob = await (await fetch(canvas.toDataURL("image/png"))).blob();
      const imageUrl = await uploadToCloudinary(blob, "image");
      await saveToFirebase(imageUrl, "");
      showToast("success", "PNG uploaded and certificate saved successfully.");
      router.push("/secure-admin/certificates");
    } catch (err) {
      console.error(err);
      showToast("error", "PNG upload failed.");
    } finally {
      setIsProcessing(false);
      setUploadProgress(0);
      setProcessingState("");
    }
  };

  const handleUploadPNG = async () => {
    if (!fetchedStudent) {
      showToast("error", "Fetch a student record first.");
      return;
    }
    if (!certData.duration.trim()) {
      showToast("error", "Please enter the course duration.");
      return;
    }
    if (!certData.dateISO || !certData.date) {
      showToast("error", "Please select the completion date.");
      return;
    }
    if (!certData.grade) {
      showToast("error", "Please fill the grade manually.");
      return;
    }

    if (eligibility && eligibility.warnings.length > 0) {
      setConfirmOverrideOpen(true);
      return;
    }

    await executeCertificateUpload();
  };

  const signatureUrl = instituteSettings.authorizedSignatureUrl?.trim() || "";

  return (
    <PageTransition>
      <div className="mb-6 sm:mb-8">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-1">Issue Smart Certificate</h1>
        <p className="text-slate-500 text-sm">Fetch student details, then edit duration, completion date, and grade before uploading.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <div className="lg:col-span-4">
          <div className="glass-card p-4 sm:p-6 rounded-2xl space-y-6 relative overflow-hidden">
            {isProcessing && (
              <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 text-center">
                <Loader2 className="w-10 h-10 text-[#6C3CE9] animate-spin mb-4" />
                <h3 className="text-slate-900 font-bold mb-2">{processingState}</h3>
                <div className="w-full bg-slate-100 rounded-full h-3 mb-2 overflow-hidden">
                  <div className="brand-gradient h-3 rounded-full transition-all duration-300 ease-out" style={{ width: `${uploadProgress}%` }} />
                </div>
                <p className="text-[#6C3CE9] font-mono text-sm">{uploadProgress}% Complete</p>
              </div>
            )}

            <div>
              <label className={labelClass}>1. Fetch Student</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={studentIdInput}
                  onChange={(e) => setStudentIdInput(e.target.value)}
                  placeholder="e.g. STO02"
                  disabled={!!fetchedStudent}
                  className={inputClass + " font-mono flex-1"}
                />
                {!fetchedStudent ? (
                  <button
                    type="button"
                    onClick={handleFetchStudent}
                    disabled={fetchingStudent || !studentIdInput}
                    className={btnPrimary + " px-4 shrink-0"}
                  >
                    <Search size={18} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setFetchedStudent(null);
                      setStudentIdInput("");
                      setEligibility(null);
                      setFetchError("");
                      setCertData(defaultCertData());
                    }}
                    className="px-4 py-2.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl transition-colors flex items-center justify-center shrink-0"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
              {fetchError && <p className="text-red-600 text-xs mt-2">{fetchError}</p>}
              {fetchedStudent && (
                <p className="text-emerald-700 text-xs mt-2 flex items-center gap-1">
                  <CheckCircle size={12} /> Verified & Auto-Generated ID:{" "}
                  {certData.id}
                </p>
              )}
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div>
                <label className={labelClass}>Name</label>
                <input value={certData.name} disabled className={inputClass + " bg-slate-50 text-slate-500 cursor-not-allowed"} />
              </div>
              <div>
                <label className={labelClass}>Course</label>
                <input value={certData.course} disabled className={inputClass + " bg-slate-50 text-slate-500 cursor-not-allowed"} />
              </div>
              <div>
                <label className={labelClass}>Duration *</label>
                <input
                  type="text"
                  value={certData.duration}
                  onChange={(e) => setCertData({ ...certData, duration: e.target.value })}
                  placeholder="e.g. 6 Months"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Completion Date *</label>
                  <input
                    type="date"
                    value={certData.dateISO}
                    onChange={(e) => {
                      const dateISO = e.target.value;
                      setCertData({
                        ...certData,
                        dateISO,
                        date: dateISO ? formatCertDate(dateISO) : "",
                      });
                    }}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Grade *</label>
                  <input
                    type="text"
                    value={certData.grade}
                    onChange={(e) => setCertData({ ...certData, grade: e.target.value.toUpperCase() })}
                    placeholder="e.g. A+"
                    className={inputClass + " font-bold"}
                  />
                </div>
              </div>
            </div>

            {eligibility && !eligibility.eligible && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-sm text-amber-900 space-y-1.5">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle size={16} className="text-amber-600 shrink-0" />
                  Eligibility Warnings (Confirmation Required):
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs">
                  {!eligibility.feesPaid && (
                    <li>
                      Student has pending fee dues (Remaining: ₹
                      {eligibility.remainingFee.toLocaleString("en-IN")}). You can still issue with confirmation.
                    </li>
                  )}
                  {!eligibility.courseCompleted && (
                    <li>
                      Student course progress is {eligibility.courseProgress}% (below 100%). You can still issue with confirmation.
                    </li>
                  )}
                  {!eligibility.testsCompleted && (
                    <li>Pending tests: {eligibility.pendingTests.join(", ")}</li>
                  )}
                </ul>
              </div>
            )}
            {eligibility?.eligible && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
                <CheckCircle size={16} /> Student satisfies all standard fee and completion checks.
              </div>
            )}

            {!signatureUrl && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-xl p-3">
                No authorized signature configured. Add one in Institute Settings to include it on certificates.
              </p>
            )}

            <div className="flex flex-col gap-3 pt-4 border-t border-slate-100">
              <button type="button" onClick={handleUploadPNG} disabled={!fetchedStudent || isProcessing} className={btnPrimary + " w-full py-3 disabled:opacity-50"}>
                <UploadCloud size={18} /> Upload PNG (Cloudinary)
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <div
            className="bg-slate-100 border border-dashed border-slate-300 p-3 sm:p-6 rounded-2xl flex justify-center items-center overflow-x-auto"
            ref={containerRef}
            style={{ minHeight: "min(500px, 60dvh)" }}
          >
            <div
              style={{
                width: "100%",
                height: `${2480 * scale}px`,
                position: "relative",
              }}
            >
              <div
                id="scale-wrapper"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                }}
              >
                <div
                  id="certificate-output"
                  ref={certRef}
                  style={{
                    width: "3508px",
                    height: "2480px",
                    backgroundColor: "#ffffff",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/certificate-template.svg"
                    alt="Template"
                    className="cert-bg"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      zIndex: 0,
                      pointerEvents: "none",
                    }}
                    crossOrigin="anonymous"
                  />

                  <div className="cert-layer student-name">{certData.name}</div>
                  <div className="cert-layer course-name" style={{ color: "#C8922E" }}>
                    {certData.course}
                  </div>
                  <div className="cert-layer text-small duration" style={{ color: "#000000" }}>
                    {certData.duration}
                  </div>
                  <div className="cert-layer text-small date" style={{ color: "#000000" }}>
                    {certData.date}
                  </div>
                  <div className="cert-layer text-small id-num" style={{ color: "#000000" }}>
                    {certData.id}
                  </div>
                  <div className="cert-layer text-small grade" style={{ color: "#000000" }}>
                    {certData.grade || "-"}
                  </div>

                  <div
                    className="cert-layer qr-code"
                    style={{
                      backgroundColor: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {certData.url && (
                      <QRCodeSVG
                        value={certData.url}
                        size={256}
                        level="H"
                        style={{ width: "100%", height: "100%" }}
                      />
                    )}
                  </div>

                  {signatureUrl && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={signatureUrl}
                        alt="Authorized Signature"
                        className="cert-layer authorized-sign"
                        crossOrigin="anonymous"
                        style={{ width: "15%", height: "15%", top: "80%", right: "44%", left: "auto" }}
                      />
                     
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
  .cert-layer { 
    position: absolute; 
    z-index: 10; 
    color: #0A2A66; 
    font-family: 'Cormorant Garamond', serif; 
    white-space: nowrap; 
    line-height: 1; 
  }
  
  .student-name { 
    left: 0; 
    top: 40.5%; 
    width: 100%; 
    text-align: center; 
    font-size: 200px; 
    letter-spacing: 0.04em; 
    font-weight: 400; 
  }

  .course-name { 
    left: 10%; 
    top: 53.7%; 
    width: 80%; 
    text-align: center; 
    font-size: 91px; 
    font-weight: 400; 
    color: #C8922E; 
  }
  
  .text-small { 
    font-size: 45px; 
    font-weight: 600; 
    font-family: system-ui, -apple-system, sans-serif; 
    text-align: center; 
    color: black; 
    line-height: 1; 
  }

  .duration { top: 80.8%; left: 16%; width: 13%; }
  .date { top: 80.8%; left: 29.5%; width: 13%; }
  .id-num { top: 80.8%; left: 43.2%; width: 13%; }
  .grade { top: 80.8%; left: 57.5%; width: 13%; }
  
  .qr-code { top: 70.9%; left: 73.37%; width: 220px; height: 220px; padding: 10px; border: 2px solid #000; }

  .authorized-sign {
    top: 78%;
    right: 8%;
    left: auto;
    width: 420px;
    height: 160px;
    object-fit: contain;
    white-space: normal;
  }

  .authorized-sign-label {
    top: 86%;
    right: 8%;
    left: auto;
    width: 420px;
    text-align: center;
    font-size: 36px;
    font-weight: 600;
    font-family: system-ui, -apple-system, sans-serif;
    color: #334155;
  }
`}} />

      <ConfirmDialog
        open={confirmOverrideOpen}
        title="Confirm Certificate Issuance"
        message={[
          ...(eligibility?.warnings || []),
          "Existing fee balances and course progress records will remain unchanged.",
        ].join("\n\n")}
        confirmLabel="Continue & Issue"
        loading={isProcessing}
        onCancel={() => setConfirmOverrideOpen(false)}
        onConfirm={async () => {
          setConfirmOverrideOpen(false);
          await executeCertificateUpload();
        }}
      />
    </PageTransition>
  );
}
