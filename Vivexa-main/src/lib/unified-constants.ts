import type { Permission, UserRole } from "@/types/rbac";

export const PRIMARY_SUPER_ADMIN_EMAIL = "vivek38@gmail.com";

export const UNIFIED_USERS_COLLECTION = "unified_users";
export const INTERNSHIP_CERTIFICATES_COLLECTION = "internship_certificates";
export const INTERNSHIP_TEMPLATES_COLLECTION = "internship_letter_templates";
export const INTERNSHIP_DEFAULT_TEMPLATE_DOC = "default";

export const INTERNSHIP_LETTERHEAD_PUBLIC_PATH =
  "/letterhead/internship-letterhead.pdf";

export type OrganizationKey = "vivexa" | "vit";

export function isPrimarySuperAdminEmail(email?: string | null): boolean {
  return String(email || "").trim().toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL;
}

export interface VitRolePreset {
  id: string;
  label: string;
  description: string;
  baseRole: UserRole;
  permissions: Permission[];
}

export const VIT_ALL_PERMISSIONS: Permission[] = [
  "dashboard",
  "manage_users",
  "manage_students",
  "manage_courses",
  "manage_admissions",
  "manage_fees",
  "manage_certificates",
  "manage_tests",
  "manage_batches",
  "manage_classes",
  "manage_attendance",
  "manage_assignments",
  "manage_materials",
  "manage_recordings",
  "manage_enquiries",
  "manage_settings",
  "view_reports",
  "view_audit_logs",
  "manage_approvals",
  "manage_leaves",
  "manage_discounts",
  "manage_notices",
  "manage_banners",
];

export const VIT_ADMIN_DEFAULT_PERMISSIONS: Permission[] = [
  "dashboard",
  "manage_users",
  "manage_students",
  "manage_courses",
  "manage_admissions",
  "manage_fees",
  "manage_certificates",
  "manage_tests",
  "manage_batches",
  "manage_classes",
  "manage_attendance",
  "manage_enquiries",
  "manage_materials",
  "manage_leaves",
  "view_reports",
  "manage_discounts",
  "manage_notices",
  "manage_banners",
];

export const VIT_TRAINER_DEFAULT_PERMISSIONS: Permission[] = [
  "dashboard",
  "manage_batches",
  "manage_classes",
  "manage_attendance",
  "manage_tests",
  "manage_assignments",
  "manage_materials",
  "manage_recordings",
  "manage_leaves",
];

export const VIT_ROLE_PRESETS: VitRolePreset[] = [
  {
    id: "super_admin",
    label: "Super Admin",
    description: "Unrestricted VIT administration, approvals, settings, and audit logs.",
    baseRole: "Super Admin",
    permissions: VIT_ALL_PERMISSIONS,
  },
  {
    id: "admin",
    label: "Institute Administrator",
    description: "Full operational administration (sensitive deletions require Super Admin approval).",
    baseRole: "Admin",
    permissions: VIT_ADMIN_DEFAULT_PERMISSIONS,
  },
  {
    id: "admission_manager",
    label: "Admission Manager",
    description: "Inquiries, admissions, students, fees, discounts, and batches.",
    baseRole: "Admin",
    permissions: [
      "dashboard",
      "manage_admissions",
      "manage_students",
      "manage_enquiries",
      "manage_fees",
      "manage_discounts",
      "manage_batches",
      "manage_courses",
      "view_reports",
    ],
  },
  {
    id: "accounts_manager",
    label: "Accounts & Fee Manager",
    description: "Fee ledger, installment receipts, discounts, and analytics.",
    baseRole: "Admin",
    permissions: [
      "dashboard",
      "manage_students",
      "manage_fees",
      "manage_discounts",
      "manage_certificates",
      "view_reports",
    ],
  },
  {
    id: "academic_coordinator",
    label: "Academic & Certificates Coordinator",
    description: "Courses, batches, attendance, exams, certificates, and verification.",
    baseRole: "Admin",
    permissions: [
      "dashboard",
      "manage_courses",
      "manage_batches",
      "manage_classes",
      "manage_attendance",
      "manage_tests",
      "manage_certificates",
      "manage_materials",
      "manage_recordings",
      "manage_leaves",
    ],
  },
  {
    id: "trainer",
    label: "Teaching Team (Trainer)",
    description: "Assigned batches, live classes, attendance, tests, materials, and recordings.",
    baseRole: "Trainer",
    permissions: VIT_TRAINER_DEFAULT_PERMISSIONS,
  },
];

export const VIVEXA_ROLE_PRESETS: {
  id: string;
  label: string;
  description: string;
  isSuperAdmin: boolean;
  departments: string[];
}[] = [
  {
    id: "vivexa_super_admin",
    label: "Vivexa Tech Super Admin",
    description: "Full unrestricted control over all Vivexa Tech modules.",
    isSuperAdmin: true,
    departments: ["management"],
  },
  {
    id: "hr_manager",
    label: "HR Manager",
    description: "Employees, interns, internship letters, careers, and applications.",
    isSuperAdmin: false,
    departments: ["hr"],
  },
  {
    id: "operations_manager",
    label: "Operations Manager",
    description: "Services, portfolio projects, client logos, and country approvals.",
    isSuperAdmin: false,
    departments: ["operations"],
  },
  {
    id: "seo_lead",
    label: "SEO & Content Lead",
    description: "Blogs, search metadata, and country SEO workflows.",
    isSuperAdmin: false,
    departments: ["seo"],
  },
  {
    id: "support_specialist",
    label: "Support Specialist",
    description: "Customer enquiries and read access across catalogs.",
    isSuperAdmin: false,
    departments: ["support"],
  },
  {
    id: "management_reviewer",
    label: "Management Reviewer",
    description: "Read-only analytics plus approval queue reviews.",
    isSuperAdmin: false,
    departments: ["management"],
  },
];
