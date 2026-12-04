import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { getVitDb } from "@/lib/vit/firebase";

export type CertificateEligibility = {
  studentExists: boolean;
  eligible: boolean;
  reasons: string[];
  warnings: string[];
  feesPaid: boolean;
  courseCompleted: boolean;
  testsCompleted: boolean;
  courseProgress: number;
  remainingFee: number;
  pendingTests: string[];
  pendingFeesWarning: string | null;
  incompleteCourseWarning: string | null;
};

export async function checkCertificateEligibility(
  studentId: string,
): Promise<CertificateEligibility> {
  const reasons: string[] = [];
  const warnings: string[] = [];
  let feesPaid = false;
  let courseCompleted = false;
  let testsCompleted = true;
  let courseProgress = 0;
  let remainingFee = 0;
  let studentExists = false;
  const pendingTests: string[] = [];

  const feeSnap = await getDoc(doc(getVitDb(), "student_fees", studentId));
  if (!feeSnap.exists()) {
    reasons.push("No fee record found for this student.");
    warnings.push("Student has pending fee dues. Do you still want to issue the certificate?");
  } else {
    const fee = feeSnap.data();
    remainingFee = Math.max(0, Number(fee.remainingFee ?? 0));
    feesPaid =
      fee.paymentStatus === "Paid" ||
      (remainingFee <= 0 && Number(fee.paidAmount ?? 0) >= Number(fee.totalFee ?? 0));
    if (!feesPaid) {
      const msg = "Student has pending fee dues. Do you still want to issue the certificate?";
      reasons.push(`Pending fee due: ₹${remainingFee.toLocaleString("en-IN")}`);
      warnings.push(msg);
    }
  }

  const studentSnap = await getDoc(doc(getVitDb(), "students", studentId));
  if (studentSnap.exists()) {
    studentExists = true;
    const data = studentSnap.data();
    const enrolled = data.enrolledCourse;
    courseProgress = Number(enrolled?.progress ?? data.progress ?? 0);
    courseCompleted = courseProgress >= 100;
    if (!courseCompleted) {
      const msg = "Student course progress is below 100%. Do you still want to issue the certificate?";
      reasons.push(`Course progress is ${courseProgress}% (below 100%).`);
      warnings.push(msg);
    }
  } else {
    reasons.push("Student profile not found.");
  }

  const testsSnap = await getDocs(collection(getVitDb(), "students", studentId, "tests"));
  if (testsSnap.empty) {
    testsCompleted = true;
  } else {
    testsSnap.forEach((d) => {
      const t = d.data();
      if (t.enabled !== false && t.status !== "completed" && t.status !== "disabled") {
        testsCompleted = false;
        pendingTests.push(t.title || d.id);
      }
    });
    if (!testsCompleted) {
      const msg = `Pending required tests: ${pendingTests.join(", ")}`;
      reasons.push(msg);
      warnings.push(msg);
    }
  }

  const eligible = studentExists && feesPaid && courseCompleted && testsCompleted;

  return {
    studentExists,
    eligible,
    reasons,
    warnings,
    feesPaid,
    courseCompleted,
    testsCompleted,
    courseProgress,
    remainingFee,
    pendingTests,
    pendingFeesWarning: !feesPaid
      ? "Student has pending fee dues. Do you still want to issue the certificate?"
      : null,
    incompleteCourseWarning: !courseCompleted
      ? "Student course progress is below 100%. Do you still want to issue the certificate?"
      : null,
  };
}
