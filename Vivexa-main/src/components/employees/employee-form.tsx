"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PhotoUpload } from "@/components/employees/photo-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  INTERNSHIP_SHIFTS,
  type Employee,
  type EmployeeFormData,
  type EmployeeStatus,
  type InternshipShift,
} from "@/types/employee";

function createEmployeeSchema(allowLegacyEmptyShift: boolean) {
  return z
    .object({
      name: z.string().min(2, "Full name is required"),
      designation: z.string().min(2, "Designation is required"),
      department: z.string().optional(),
      phone: z
        .string()
        .min(8, "Phone number is required")
        .refine((value) => {
          const digits = value.replace(/\D/g, "");
          const national =
            digits.length === 12 && digits.startsWith("91")
              ? digits.slice(2)
              : digits.length === 11 && digits.startsWith("0")
                ? digits.slice(1)
                : digits;
          return national.length === 10 && /^[6-9]/.test(national);
        }, "Enter a valid Indian mobile number"),
      employeeType: z.enum(["Employee", "Intern"]),
      profilePhoto: z.string().min(1, "Profile photo is required"),
      joinedDate: z.string().min(1, "Joined date is required"),
      internshipStartDate: z.string().optional(),
      internshipEndDate: z.string().optional(),
      internshipShift: z.enum(["Day Shift", "Evening Shift", "Online"]).optional(),
      status: z.enum(["Active", "Inactive", "Internship Completed"]),
    })
    .superRefine((values, ctx) => {
      if (
        values.employeeType === "Intern" &&
        !values.internshipShift &&
        !allowLegacyEmptyShift
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["internshipShift"],
          message: "Internship Shift is required",
        });
      }
    });
}

type FormValues = z.infer<ReturnType<typeof createEmployeeSchema>>;

type EmployeeFormProps = {
  mode: "create" | "edit";
  initialData?: Employee;
  disableAutoRedirectOnComplete?: boolean;
  onSubmit: (data: EmployeeFormData) => Promise<void>;
};

export function EmployeeForm({
  mode,
  initialData,
  disableAutoRedirectOnComplete = false,
  onSubmit,
}: EmployeeFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const hasIssuedCertificate =
    mode === "edit" && Boolean(initialData?.latestInternshipCertificateId);
  const allowLegacyEmptyShift =
    mode === "edit" &&
    initialData?.employeeType === "Intern" &&
    !initialData?.internshipShift;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(createEmployeeSchema(allowLegacyEmptyShift)),
    defaultValues: {
      name: initialData?.name ?? "",
      designation: initialData?.designation ?? "",
      department: initialData?.department ?? "",
      phone: initialData?.phone ?? "",
      employeeType: initialData?.employeeType ?? "Employee",
      profilePhoto: initialData?.profilePhoto ?? "",
      joinedDate: initialData?.joinedDate
        ? initialData.joinedDate.slice(0, 10)
        : new Date().toISOString().slice(0, 10),
      internshipStartDate:
        initialData?.internshipStartDate?.slice(0, 10) ||
        initialData?.joinedDate?.slice(0, 10) ||
        new Date().toISOString().slice(0, 10),
      internshipEndDate: initialData?.internshipEndDate?.slice(0, 10) || "",
      internshipShift: initialData?.internshipShift,
      status: initialData?.status ?? "Active",
    },
  });

  const profilePhoto = watch("profilePhoto");
  const name = watch("name");
  const employeeType = watch("employeeType");
  const status = watch("status");
  const joinedDate = watch("joinedDate");
  const internshipShift = watch("internshipShift");

  const submit = handleSubmit(async (values) => {
    setSaving(true);
    try {
      const todayYmd = new Date().toISOString().slice(0, 10);
      const startYmd = hasIssuedCertificate
        ? initialData?.internshipStartDate?.slice(0, 10) ||
          initialData?.joinedDate?.slice(0, 10) ||
          values.joinedDate.slice(0, 10)
        : values.internshipStartDate?.trim() || values.joinedDate.slice(0, 10);
      const endYmd = hasIssuedCertificate
        ? initialData?.internshipEndDate?.slice(0, 10) || undefined
        : values.status === "Internship Completed"
          ? values.internshipEndDate?.trim() || todayYmd
          : values.internshipEndDate?.trim() || undefined;

      await onSubmit({
        ...values,
        department: values.department?.trim() || undefined,
        joinedDate: new Date(values.joinedDate).toISOString(),
        internshipStartDate:
          values.employeeType === "Intern" ? startYmd : undefined,
        internshipEndDate:
          values.employeeType === "Intern" ? endYmd : undefined,
        internshipShift:
          values.employeeType === "Intern" ? values.internshipShift : undefined,
      });

      toast.success(
        mode === "create"
          ? values.employeeType === "Intern"
            ? "Intern created successfully"
            : "Employee created successfully"
          : values.employeeType === "Intern"
            ? "Intern updated successfully"
            : "Employee updated successfully",
      );

      if (
        !(
          disableAutoRedirectOnComplete &&
          !hasIssuedCertificate &&
          initialData?.status !== "Internship Completed" &&
          values.employeeType === "Intern" &&
          values.status === "Internship Completed"
        )
      ) {
        router.push("/employees");
        router.refresh();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  });

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {mode === "create"
              ? "Employee Details"
              : employeeType === "Intern"
                ? "Edit Intern"
                : "Edit Employee"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <PhotoUpload
            value={profilePhoto}
            name={name}
            onChange={(url) =>
              setValue("profilePhoto", url, { shouldValidate: true })
            }
          />
          {errors.profilePhoto ? (
            <p className="text-sm text-destructive">{errors.profilePhoto.message}</p>
          ) : null}

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" placeholder="Jane Cooper" {...register("name")} />
              {errors.name ? (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="designation">Designation</Label>
              <Input
                id="designation"
                placeholder="Software Engineer"
                {...register("designation")}
              />
              {errors.designation ? (
                <p className="text-sm text-destructive">
                  {errors.designation.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                placeholder="e.g. Engineering, Design, Marketing"
                {...register("department")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                placeholder="+91 98765 43210"
                {...register("phone")}
              />
              {errors.phone ? (
                <p className="text-sm text-destructive">{errors.phone.message}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label>Employee Type</Label>
              <Select
                value={employeeType}
                onValueChange={(value: "Employee" | "Intern") => {
                  setValue("employeeType", value, { shouldValidate: true });
                  if (value === "Employee" && status === "Internship Completed") {
                    setValue("status", "Active", { shouldValidate: true });
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Employee">Employee</SelectItem>
                  <SelectItem value="Intern">Intern</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(value: EmployeeStatus) => {
                  setValue("status", value, { shouldValidate: true });
                  if (value === "Internship Completed") {
                    const currentEnd = watch("internshipEndDate");
                    if (!currentEnd) {
                      setValue(
                        "internshipEndDate",
                        new Date().toISOString().slice(0, 10),
                      );
                    }
                    const currentStart = watch("internshipStartDate");
                    if (!currentStart && joinedDate) {
                      setValue("internshipStartDate", joinedDate.slice(0, 10));
                    }
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                  {employeeType === "Intern" ? (
                    <SelectItem value="Internship Completed">
                      Internship Completed
                    </SelectItem>
                  ) : null}
                </SelectContent>
              </Select>
              {employeeType === "Intern" &&
              status === "Internship Completed" &&
              !hasIssuedCertificate ? (
                <p className="text-xs text-teal-700 font-medium">
                  Saving will automatically generate an official A4 Internship Completion Letter (<code>VTX-INT-YYYY-XXX</code>).
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="joinedDate">Joined Date</Label>
              <Input id="joinedDate" type="date" {...register("joinedDate")} />
              {errors.joinedDate ? (
                <p className="text-sm text-destructive">
                  {errors.joinedDate.message}
                </p>
              ) : null}
            </div>

            {employeeType === "Intern" ? (
              <>
                <div className="space-y-2">
                  <Label>
                    Internship Shift
                    {!allowLegacyEmptyShift ? " *" : ""}
                  </Label>
                  <Select
                    value={internshipShift ?? ""}
                    onValueChange={(value) =>
                      setValue("internshipShift", value as InternshipShift, {
                        shouldValidate: true,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select shift..." />
                    </SelectTrigger>
                    <SelectContent>
                      {INTERNSHIP_SHIFTS.map((shiftOption) => (
                        <SelectItem key={shiftOption} value={shiftOption}>
                          {shiftOption}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.internshipShift ? (
                    <p className="text-sm text-destructive">
                      {errors.internshipShift.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="internshipStartDate">
                    Internship Start Date
                  </Label>
                  <Input
                    id="internshipStartDate"
                    type="date"
                    disabled={hasIssuedCertificate}
                    {...register("internshipStartDate")}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="internshipEndDate">
                    Internship End Date
                    {status === "Internship Completed" ? " *" : ""}
                  </Label>
                  <Input
                    id="internshipEndDate"
                    type="date"
                    disabled={hasIssuedCertificate}
                    {...register("internshipEndDate")}
                  />
                </div>

                {hasIssuedCertificate ? (
                  <div className="sm:col-span-2 rounded-xl border border-amber-300 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950">
                    Certificate{" "}
                    <span className="font-mono font-semibold">
                      {initialData?.latestInternshipCertificateId}
                    </span>{" "}
                    has already been issued. Updating profile details, shift, or photo will preserve existing certificate records unchanged; internship dates are locked after issuance.
                  </div>
                ) : null}
              </>
            ) : null}

            {mode === "edit" && initialData ? (
              <div className="space-y-2">
                <Label>Employee ID</Label>
                <Input value={initialData.employeeId} disabled />
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Employee ID</Label>
                <Input value="Auto-generated (12701…)" disabled />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={saving}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {mode === "create" ? "Save Employee" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
