"use client";

import { useAuth } from "@/context/vit/AuthContext";
import {
  canAccessPath,
  hasPermission,
  isSuperAdmin,
  requiresApproval,
  type ApprovalRequiredAction,
} from "@/lib/vit/rbac";
import type { Permission } from "@/types/rbac";

export function usePermissions() {
  const { user } = useAuth();
  const role = user?.role;
  const email = user?.email;
  const customPermissions = user?.vitPermissions;

  return {
    user,
    role,
    isSuperAdmin: isSuperAdmin(role, email),
    isTrainer: role === "Trainer" || role === "Teaching Team",
    isAdmin: role === "Admin",
    can: (permission: Permission) =>
      hasPermission(role, permission, customPermissions, email),
    canAccess: (pathname: string) =>
      canAccessPath(role, pathname, customPermissions, email),
    needsApproval: (action: ApprovalRequiredAction) => requiresApproval(role, action),
    assignedBatchIds: user?.assignedBatchIds || [],
  };
}
