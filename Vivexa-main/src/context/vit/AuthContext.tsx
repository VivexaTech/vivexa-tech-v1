"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, User, signOut as firebaseSignOut } from "firebase/auth";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { getVitAuth, getVitDb, isVitFirebaseConfigured } from "@/lib/vit/firebase";
import { logAudit } from "@/lib/vit/auditService";
import { normalizeRole } from "@/lib/vit/rbac";
import {
  isPrimarySuperAdminEmail,
  VIT_ALL_PERMISSIONS,
} from "@/lib/unified-constants";
import {
  getCachedUnifiedSession,
  SessionAuthError,
  signOutUnified,
  syncUnifiedSessionWithToken,
} from "@/lib/unified-session-client";
import type { Permission, UserRole } from "@/types/rbac";
import type { UnifiedSessionInfo } from "@/types/unified-auth";

export interface CustomUser extends User {
  role?: UserRole | string;
  roleLabel?: string;
  vitPermissions?: Permission[];
  fullName?: string;
  assignedBatchIds?: string[];
  userDocId?: string;
  staffId?: string;
  mustChangePassword?: boolean;
  isPrimarySuperAdmin?: boolean;
  isGlobalSuperAdmin?: boolean;
}

interface AuthContextType {
  user: CustomUser | null;
  loading: boolean;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  logout: async () => {},
  refreshProfile: async () => {},
});

async function loadAdminProfile(currentUser: User): Promise<CustomUser | null> {
  if (!currentUser.email) return null;
  const emailLower = currentUser.email.trim().toLowerCase();
  const isPrimary = isPrimarySuperAdminEmail(emailLower);

  let unifiedSession: UnifiedSessionInfo | null = getCachedUnifiedSession();
  if (!unifiedSession || unifiedSession.email !== emailLower) {
    try {
      const token = await currentUser.getIdToken();
      const synced = await syncUnifiedSessionWithToken(
        token,
        emailLower,
        () => currentUser.getIdToken(true),
      );
      unifiedSession = synced.session;
    } catch (err) {
      if (err instanceof SessionAuthError && (err.status === 401 || err.status === 403)) {
        if (!isPrimary) {
          console.warn("Unified session verification rejected VIT user:", err);
          return null;
        }
      } else {
        console.warn("Unified session sync unavailable; falling back to VIT profile:", err);
      }
    }
  }

  if (unifiedSession) {
    const isGlobal = unifiedSession.isPrimarySuperAdmin || unifiedSession.isGlobalSuperAdmin;
    const canEnterVit =
      isPrimary ||
      (unifiedSession.status === "active" &&
        (isGlobal || unifiedSession.organizations.vit.enabled));
    if (!canEnterVit) {
      return null;
    }
  }

  let userData: Record<string, unknown> | null = null;
  let userDocId = emailLower;

  try {
    const vitDb = getVitDb();
    const directSnap = await getDoc(doc(vitDb, "users", emailLower));
    if (directSnap.exists()) {
      userData = directSnap.data() as Record<string, unknown>;
      userDocId = directSnap.id;
    } else {
      const q = query(collection(vitDb, "users"), where("email", "==", emailLower));
      const snap = await getDocs(q);
      if (!snap.empty) {
        userData = snap.docs[0].data() as Record<string, unknown>;
        userDocId = snap.docs[0].id;
      } else if (currentUser.email !== emailLower) {
        const qRaw = query(collection(vitDb, "users"), where("email", "==", currentUser.email));
        const rawSnap = await getDocs(qRaw);
        if (!rawSnap.empty) {
          userData = rawSnap.docs[0].data() as Record<string, unknown>;
          userDocId = rawSnap.docs[0].id;
        }
      }
    }
  } catch (err) {
    if (!isPrimary && !unifiedSession) {
      throw err;
    }
  }

  if (!isPrimary && userData && userData.status !== "active") {
    return null;
  }

  const unifiedVit = unifiedSession?.organizations.vit;
  const isGlobalSuper = Boolean(
    isPrimary || unifiedSession?.isGlobalSuperAdmin,
  );

  if (!isPrimary && !unifiedSession && !userData) {
    return null;
  }

  const enhancedUser = currentUser as CustomUser;
  enhancedUser.role = isGlobalSuper
    ? "Super Admin"
    : normalizeRole(
        String(unifiedVit?.role || userData?.role || "Admin"),
        emailLower,
      );
  enhancedUser.roleLabel = isPrimary
    ? "Primary Super Admin"
    : unifiedVit?.roleLabel ||
      (typeof userData?.roleLabel === "string" ? userData.roleLabel : undefined);
  enhancedUser.vitPermissions = isGlobalSuper
    ? VIT_ALL_PERMISSIONS
    : Array.isArray(unifiedVit?.permissions)
      ? unifiedVit.permissions
      : Array.isArray(userData?.vitPermissions)
        ? (userData.vitPermissions as Permission[])
        : undefined;
  enhancedUser.fullName = String(
    userData?.fullName ||
      unifiedSession?.displayName ||
      currentUser.displayName ||
      (isPrimary ? "Vivek (Super Admin)" : emailLower),
  );
  enhancedUser.assignedBatchIds = Array.isArray(unifiedVit?.assignedBatchIds)
    ? unifiedVit.assignedBatchIds
    : Array.isArray(userData?.assignedBatchIds)
      ? userData.assignedBatchIds.map(String)
      : [];
  enhancedUser.userDocId = userDocId;
  enhancedUser.staffId =
    unifiedVit?.staffId ||
    (typeof userData?.staffId === "string" ? userData.staffId : undefined);
  enhancedUser.mustChangePassword = Boolean(userData?.mustChangePassword);
  enhancedUser.isPrimarySuperAdmin = isPrimary;
  enhancedUser.isGlobalSuperAdmin = isGlobalSuper;
  return enhancedUser;
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<CustomUser | null>(null);
  const [loading, setLoading] = useState(() => isVitFirebaseConfigured());

  const refreshProfile = useCallback(async () => {
    if (!isVitFirebaseConfigured()) {
      setUser(null);
      return;
    }
    const vitAuth = getVitAuth();
    const current = vitAuth.currentUser;
    if (!current) {
      setUser(null);
      return;
    }
    try {
      const profile = await loadAdminProfile(current);
      if (profile) {
        setUser(profile);
      } else {
        await firebaseSignOut(vitAuth);
        setUser(null);
      }
    } catch (error) {
      console.error("Error refreshing profile:", error);
    }
  }, []);

  useEffect(() => {
    if (!isVitFirebaseConfigured()) {
      return;
    }

    const vitAuth = getVitAuth();
    const unsubscribe = onAuthStateChanged(vitAuth, async (currentUser) => {
      if (currentUser && currentUser.email) {
        try {
          const profile = await loadAdminProfile(currentUser);
          if (profile) {
            setUser(profile);
            if (!profile.mustChangePassword) {
              await logAudit(profile, "login").catch(() => {});
            }
          } else {
            await firebaseSignOut(vitAuth);
            setUser(null);
          }
        } catch (error) {
          console.error("Error fetching VIT user profile:", error);
          await firebaseSignOut(vitAuth);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const logout = async () => {
    try {
      await logAudit(user, "logout").catch(() => {});
      await signOutUnified();
      setUser(null);
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
