import type { AppModule, GranularCapabilities, PermissionLevel, UserStatus } from "@/types/auth";
import type { Permission, UserRole } from "@/types/rbac";

export interface VivexaOrganizationMembership {
  enabled: boolean;
  isSuperAdmin: boolean;
  roleLabel?: string;
  departments: string[];
  permissions?: Partial<Record<AppModule, PermissionLevel>>;
  capabilities?: GranularCapabilities;
  reportingManagerId?: string;
}

export interface VitOrganizationMembership {
  enabled: boolean;
  role: UserRole;
  roleLabel?: string;
  permissions?: Permission[];
  assignedBatchIds?: string[];
  staffId?: string;
}

export interface UnifiedUser {
  id: string; // normalized lowercase email
  email: string;
  displayName: string;
  jobTitle?: string;
  primaryAuthUid?: string;
  vitAuthUid?: string;
  status: UserStatus;
  isPrimarySuperAdmin: boolean;
  isGlobalSuperAdmin: boolean;
  organizations: {
    vivexa: VivexaOrganizationMembership;
    vit: VitOrganizationMembership;
  };
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  lastLoginAt?: string;
}

export interface UnifiedUserUpsertInput {
  displayName: string;
  email: string;
  jobTitle?: string;
  status: UserStatus;
  password?: string;
  sendResetLink?: boolean;
  isGlobalSuperAdmin?: boolean;
  organizations: {
    vivexa: VivexaOrganizationMembership;
    vit: VitOrganizationMembership;
  };
}

export interface UnifiedSessionInfo {
  email: string;
  displayName: string;
  status: UserStatus;
  isPrimarySuperAdmin: boolean;
  isGlobalSuperAdmin: boolean;
  organizations: {
    vivexa: VivexaOrganizationMembership;
    vit: VitOrganizationMembership;
  };
  customTokens: {
    vivexa?: string | null;
    vit?: string | null;
  };
  adminConfigured: {
    vivexa: boolean;
    vit: boolean;
  };
}
