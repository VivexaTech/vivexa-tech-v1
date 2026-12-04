"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Download, ExternalLink, Award } from "lucide-react";
import { toast } from "sonner";
import { PageTransition } from "@/components/layout/page-transition";
import { EmployeeForm } from "@/components/employees/employee-form";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getEmployeeByEmployeeId,
  updateEmployee,
} from "@/lib/firebase/employees";
import { useAuth } from "@/contexts/auth-context";
import {
  downloadInternshipCertificatePdf,
  triggerInternshipCertificateIssue,
} from "@/lib/internship-letter-client";
import type { Employee, EmployeeFormData } from "@/types/employee";
import type { InternshipCertificateRecord } from "@/types/internship-certificate";
import Link from "next/link";

export default function EditEmployeePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { can, loading: authLoading } = useAuth();
  const canWrite = can("employees", "write");
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [issuedResult, setIssuedResult] = useState<{
    record: InternshipCertificateRecord;
    alreadyIssued: boolean;
    usedLetterhead: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await getEmployeeByEmployeeId(params.id);
        if (!cancelled) {
          setEmployee(data);
          if (!data) router.replace("/employees");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id, router]);

  const handleSubmit = async (data: EmployeeFormData) => {
    if (!canWrite) {
      throw new Error("You do not have permission to edit employees or interns.");
    }
    const hadIssuedCertBeforeEdit =
      Boolean(employee?.latestInternshipCertificateId) ||
      employee?.status === "Internship Completed";

    await updateEmployee(params.id, data);

    // Preserve already issued certificates — never silently trigger re-issuance on profile edit.
    if (
      !hadIssuedCertBeforeEdit &&
      data.employeeType === "Intern" &&
      data.status === "Internship Completed"
    ) {
      try {
        const res = await triggerInternshipCertificateIssue({
          internUid: params.id,
          department: data.department || data.designation,
          startDate: data.internshipStartDate || data.joinedDate.slice(0, 10),
          endDate: data.internshipEndDate || new Date().toISOString().slice(0, 10),
        });
        setIssuedResult(res);
      } catch (err) {
        toast.warning(
          `Intern updated, but auto certificate generation failed: ${err instanceof Error ? err.message : "Server error"}`,
        );
        router.push("/employees");
      }
    }
  };

  if (loading || authLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!employee) return null;

  if (!canWrite) {
    return (
      <PageTransition>
        <div className="mx-auto max-w-xl rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-950">
          You have read-only access to Employees and cannot edit profiles.
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {employee.employeeType === "Intern" ? "Edit Intern" : "Edit Employee"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Update profile details for {employee.name}
          </p>
        </div>
        <EmployeeForm
          mode="edit"
          initialData={employee}
          disableAutoRedirectOnComplete
          onSubmit={handleSubmit}
        />

        {issuedResult ? (
          <Dialog
            open
            onOpenChange={(open) => {
              if (!open) {
                setIssuedResult(null);
                router.push("/employees");
              }
            }}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  {issuedResult.alreadyIssued
                    ? "Existing Original Internship Letter Ready"
                    : "Internship Completion Letter Generated"}
                </DialogTitle>
                <DialogDescription>
                  Certificate ID{" "}
                  <strong className="font-mono text-foreground">
                    {issuedResult.record.certificateId}
                  </strong>{" "}
                  for <strong>{issuedResult.record.internNameSnapshot}</strong>.
                  {issuedResult.alreadyIssued
                    ? " An active original letter was already issued for this intern and is preserved immutably."
                    : ""}
                </DialogDescription>
              </DialogHeader>

              {!issuedResult.usedLetterhead ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                  Note: Official letterhead file <code>public/letterhead/internship-letterhead.pdf</code> is not placed yet; PDF uses clean A4 layout margins until uploaded.
                </div>
              ) : null}

              <DialogFooter className="flex-wrap gap-2 sm:justify-between">
                <Button variant="outline" asChild>
                  <Link
                    href={`/verify/${issuedResult.record.certificateId}`}
                    target="_blank"
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Verify Page
                  </Link>
                </Button>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIssuedResult(null);
                      router.push("/employees/internship-letters");
                    }}
                  >
                    <Award className="mr-2 h-4 w-4" />
                    Letters Registry
                  </Button>
                  <Button
                    onClick={() =>
                      downloadInternshipCertificatePdf(
                        issuedResult.record.certificateId,
                        "download",
                      )
                    }
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download Letter
                  </Button>
                </div>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}
      </div>
    </PageTransition>
  );
}
