"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, CheckCircle2, Download, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { PageTransition } from "@/components/layout/page-transition";
import { EmployeeForm } from "@/components/employees/employee-form";
import { createEmployee } from "@/lib/firebase/employees";
import {
  downloadInternshipCertificatePdf,
  triggerInternshipCertificateIssue,
} from "@/lib/internship-letter-client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { EmployeeFormData } from "@/types/employee";
import type { InternshipCertificateRecord } from "@/types/internship-certificate";

export default function NewEmployeePage() {
  const router = useRouter();
  const [issuedResult, setIssuedResult] = useState<{
    record: InternshipCertificateRecord;
    usedLetterhead: boolean;
  } | null>(null);

  const handleSubmit = async (data: EmployeeFormData) => {
    const created = await createEmployee(data);
    if (
      data.employeeType === "Intern" &&
      data.status === "Internship Completed"
    ) {
      try {
        const res = await triggerInternshipCertificateIssue({
          internUid: created.employeeId,
          department: data.department || data.designation,
          startDate: data.internshipStartDate || data.joinedDate.slice(0, 10),
          endDate: data.internshipEndDate || new Date().toISOString().slice(0, 10),
        });
        setIssuedResult({
          record: res.record,
          usedLetterhead: res.usedLetterhead,
        });
      } catch (err) {
        toast.warning(
          `Intern saved, but certificate generation deferred: ${err instanceof Error ? err.message : "Server error"}`,
        );
        router.push("/employees");
      }
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            Add Employee
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a new employee or intern profile. Employee ID is generated
            automatically (12701, 12702, …).
          </p>
        </div>
        <EmployeeForm
          mode="create"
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
                  Internship Completion Letter Generated
                </DialogTitle>
                <DialogDescription>
                  Certificate ID{" "}
                  <strong className="font-mono text-foreground">
                    {issuedResult.record.certificateId}
                  </strong>{" "}
                  has been permanently recorded for{" "}
                  <strong>{issuedResult.record.internNameSnapshot}</strong>.
                </DialogDescription>
              </DialogHeader>

              {!issuedResult.usedLetterhead ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                  Note: Official blank letterhead <code>public/letterhead/internship-letterhead.pdf</code> is not placed yet; PDF generated with standard A4 borders until the letterhead file is added.
                </div>
              ) : null}

              <DialogFooter className="flex-wrap gap-2 sm:justify-between">
                <Button variant="outline" asChild>
                  <Link
                    href={`/verify/${issuedResult.record.certificateId}`}
                    target="_blank"
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Public Verification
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
                    View Letters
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
                    Download PDF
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
