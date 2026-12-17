"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { getClientAuth, isVivexaFirebaseConfigured } from "@/lib/firebase/client";
import { ensurePrimaryAdmin, getAdminUser } from "@/lib/firebase/admin-users";
import { getDepartments } from "@/lib/firebase/departments";
import { isPrimarySuperAdminEmail } from "@/lib/unified-constants";
import {
  getCachedUnifiedSession,
  SessionAuthError,
  signInUnifiedWithPassword,
  signOutUnified,
  syncUnifiedSessionWithToken,
  UNIFIED_SESSION_EVENT,
} from "@/lib/unified-session-client";
import {
  resolveUserPermissions,
  canView,
  canWrite,
  requiresApproval,
  canDelete,
  canApprove,
  isFull,
} from "@/lib/permissions";
import type { AdminUser, AppModule, ModulePermissions, PermissionLevel } from "@/types/auth";
import type { Department } from "@/types/department";
import type { UnifiedSessionInfo } from "@/types/unified-auth";

function loginErrorMessage(error: unknown) {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/invalid-credential":
      case "auth/invalid-login-credentials":
      case "auth/user-not-found":
      case "auth/wrong-password":
      case "auth/invalid-email":
        return "Invalid email or password. Sign in with a user registered in the system.";
      case "auth/too-many-requests":
        return "Too many sign-in attempts. Wait a few minutes and try again.";
      case "auth/user-disabled":
        return "This administrator account has been disabled.";
      case "auth/operation-not-allowed":
        return "Email/password sign-in is turned off in the Firebase console.";
      case "auth/network-request-failed":
        return "Network error. Check your connection and try again.";
      case "auth/invalid-api-key":
        return "Firebase API key is invalid. Check NEXT_PUBLIC_VIVEXA_FIREBASE_API_KEY in .env.";
      case "auth/email-already-in-use":
        return "That email already has an account. Sign in instead.";
      case "auth/weak-password":
        return "Password is too weak. Use at least 6 characters.";
      default:
        return error.message || "Sign in failed.";
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Sign in failed.";
}

type AuthAction = "view" | "write" | "delete" | "approve" | "approval_required" | "full";

type AuthContextValue = {
  user: User | null;
  adminUser: AdminUser | null;
  unifiedSession: UnifiedSessionInfo | null;
  departments: Department[];
  permissions: ModulePermissions;
  isSuperAdmin: boolean;
  isPrimarySuperAdmin: boolean;
  isGlobalSuperAdmin: boolean;
  hasVivexaAccess: boolean;
  hasVitAccess: boolean;
  isDeactivated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<UnifiedSessionInfo | null>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  can: (module: AppModule, action?: AuthAction) => boolean;
  getModuleLevel: (module: AppModule) => PermissionLevel;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function buildAdminUserFromUnifiedSession(
  uid: string,
  session: UnifiedSessionInfo,
): AdminUser {
  const vivexa = session.organizations.vivexa;
  const isSuper =
    session.isPrimarySuperAdmin || session.isGlobalSuperAdmin || vivexa.isSuperAdmin;
  return {
    id: uid,
    email: session.email,
    displayName: session.displayName,
    departments: vivexa.departments || (isSuper ? ["management"] : []),
    status: session.status,
    isSuperAdmin: isSuper,
    permissions: vivexa.permissions || {},
    capabilities: isSuper
      ? {
          canDelete: true,
          canPublish: true,
          canApprove: true,
          canExport: true,
          canManageSettings: true,
          canManageUsers: true,
        }
      : vivexa.capabilities || {},
    reportingManagerId: vivexa.reportingManagerId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [unifiedSession, setUnifiedSession] = useState<UnifiedSessionInfo | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(() => isVivexaFirebaseConfigured());

  const hydrateForFirebaseUser = useCallback(async (firebaseUser: User) => {
    const emailLower = (firebaseUser.email || "").trim().toLowerCase();
    try {
      let session = getCachedUnifiedSession();
      if (!session || session.email !== emailLower) {
        const token = await firebaseUser.getIdToken();
        const synced = await syncUnifiedSessionWithToken(
          token,
          emailLower,
          () => firebaseUser.getIdToken(true),
        );
        session = synced.session;
      }

      if (session) {
        setUnifiedSession(session);
        const canEnterVivexa =
          session.status === "active" &&
          (session.isPrimarySuperAdmin ||
            session.isGlobalSuperAdmin ||
            session.organizations.vivexa.enabled);

        if (!canEnterVivexa) {
          setAdminUser(null);
          return;
        }

        const [profile, depts] = await Promise.all([
          ensurePrimaryAdmin(firebaseUser).catch(() => null),
          getDepartments().catch(() => []),
        ]);
        setDepartments(depts);
        setAdminUser(
          profile
            ? {
                ...profile,
                displayName: session.displayName || profile.displayName,
                status: session.status,
                isSuperAdmin:
                  session.isPrimarySuperAdmin ||
                  session.isGlobalSuperAdmin ||
                  session.organizations.vivexa.isSuperAdmin,
                departments: session.organizations.vivexa.departments,
                permissions: session.organizations.vivexa.permissions || {},
                capabilities:
                  session.isPrimarySuperAdmin ||
                  session.isGlobalSuperAdmin ||
                  session.organizations.vivexa.isSuperAdmin
                    ? {
                        canDelete: true,
                        canPublish: true,
                        canApprove: true,
                        canExport: true,
                        canManageSettings: true,
                        canManageUsers: true,
                      }
                    : session.organizations.vivexa.capabilities || {},
              }
            : buildAdminUserFromUnifiedSession(firebaseUser.uid, session),
        );
        return;
      }

      // Admin SDK returned 503 (local env without service accounts): use Firebase client docs cleanly
      const [profile, depts] = await Promise.all([
        ensurePrimaryAdmin(firebaseUser),
        getDepartments().catch(() => []),
      ]);
      setAdminUser(profile);
      setDepartments(depts);
    } catch (err) {
      const isRevokedSession =
        (err instanceof SessionAuthError && err.status === 401) ||
        (err instanceof FirebaseError &&
          (err.code === "auth/user-token-expired" ||
            err.code === "auth/user-disabled" ||
            err.code === "auth/invalid-user-token" ||
            err.code === "auth/user-not-found"));
      if (isRevokedSession) {
        await firebaseSignOut(getClientAuth()).catch(() => {});
        setUnifiedSession(null);
        setUser(null);
      } else {
        console.error("Error loading Vivexa user profile:", err);
      }
      setAdminUser(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken(true);
      const emailLower = (user.email || "").trim().toLowerCase();
      const { session } = await syncUnifiedSessionWithToken(token, emailLower).catch(
        () => ({ session: null, serverConfigured: false }),
      );
      if (session) {
        setUnifiedSession(session);
      }
      const [profile, depts] = await Promise.all([
        getAdminUser(user.uid),
        getDepartments().catch(() => []),
      ]);
      if (profile) {
        setAdminUser(profile);
      } else if (session) {
        setAdminUser(buildAdminUserFromUnifiedSession(user.uid, session));
      }
      setDepartments(depts);
    } catch (err) {
      console.error("Failed to refresh profile:", err);
    }
  }, [user]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<UnifiedSessionInfo | null>).detail ?? null;
      setUnifiedSession(detail);
    };
    window.addEventListener(UNIFIED_SESSION_EVENT, handler);
    return () => window.removeEventListener(UNIFIED_SESSION_EVENT, handler);
  }, []);

  useEffect(() => {
    if (!isVivexaFirebaseConfigured()) {
      return;
    }

    const unsubscribe = onAuthStateChanged(getClientAuth(), async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        await hydrateForFirebaseUser(nextUser);
      } else {
        setAdminUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [hydrateForFirebaseUser]);

  const isPrimarySuperAdmin = useMemo(() => {
    return Boolean(
      unifiedSession?.isPrimarySuperAdmin ||
        isPrimarySuperAdminEmail(adminUser?.email || user?.email),
    );
  }, [unifiedSession, adminUser?.email, user?.email]);

  const isGlobalSuperAdmin = useMemo(() => {
    return Boolean(isPrimarySuperAdmin || unifiedSession?.isGlobalSuperAdmin);
  }, [isPrimarySuperAdmin, unifiedSession?.isGlobalSuperAdmin]);

  const isSuperAdmin = Boolean(
    isPrimarySuperAdmin || isGlobalSuperAdmin || adminUser?.isSuperAdmin,
  );

  const permissions = useMemo(() => {
    return resolveUserPermissions(
      adminUser
        ? {
            ...adminUser,
            isSuperAdmin,
          }
        : null,
      departments,
    );
  }, [adminUser, departments, isSuperAdmin]);

  const isDeactivated = Boolean(
    !isPrimarySuperAdmin &&
      ((unifiedSession && unifiedSession.status !== "active") ||
        (adminUser && adminUser.status !== "active")),
  );

  const hasVivexaAccess = useMemo(() => {
    if (isPrimarySuperAdmin || isGlobalSuperAdmin) return true;
    if (unifiedSession) {
      return (
        unifiedSession.status === "active" &&
        unifiedSession.organizations.vivexa.enabled
      );
    }
    return Boolean(adminUser && adminUser.status === "active");
  }, [isPrimarySuperAdmin, isGlobalSuperAdmin, unifiedSession, adminUser]);

  const hasVitAccess = useMemo(() => {
    if (isPrimarySuperAdmin || isGlobalSuperAdmin) return true;
    if (unifiedSession) {
      return (
        unifiedSession.status === "active" &&
        unifiedSession.organizations.vit.enabled
      );
    }
    return false;
  }, [isPrimarySuperAdmin, isGlobalSuperAdmin, unifiedSession]);

  const getModuleLevel = useCallback(
    (module: AppModule): PermissionLevel => {
      return permissions[module] || "none";
    },
    [permissions],
  );

  const can = useCallback(
    (module: AppModule, action: AuthAction = "view"): boolean => {
      if (isPrimarySuperAdmin || isGlobalSuperAdmin) return true;
      if (!adminUser || isDeactivated || !hasVivexaAccess) return false;
      if (isSuperAdmin) return true;

      const level = permissions[module] || "none";

      switch (action) {
        case "view":
          return canView(level);
        case "write":
          return canWrite(level);
        case "approval_required":
          return requiresApproval(level);
        case "delete":
          return canDelete(level) || Boolean(adminUser.capabilities?.canDelete);
        case "approve":
          return canApprove(level) || Boolean(adminUser.capabilities?.canApprove);
        case "full":
          return isFull(level);
        default:
          return false;
      }
    },
    [
      isPrimarySuperAdmin,
      isGlobalSuperAdmin,
      adminUser,
      isDeactivated,
      hasVivexaAccess,
      isSuperAdmin,
      permissions,
    ],
  );

  const login = useCallback(async (email: string, password: string) => {
    try {
      const { session } = await signInUnifiedWithPassword(
        email,
        password,
        "vivexa",
      );
      if (session) {
        setUnifiedSession(session);
      }
      return session;
    } catch (error) {
      throw new Error(loginErrorMessage(error));
    }
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    try {
      await createUserWithEmailAndPassword(
        getClientAuth(),
        normalizedEmail,
        password,
      );
    } catch (error) {
      throw new Error(loginErrorMessage(error));
    }
  }, []);

  const logout = useCallback(async () => {
    await signOutUnified();
    setAdminUser(null);
    setUnifiedSession(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      adminUser,
      unifiedSession,
      departments,
      permissions,
      isSuperAdmin,
      isPrimarySuperAdmin,
      isGlobalSuperAdmin,
      hasVivexaAccess,
      hasVitAccess,
      isDeactivated,
      loading,
      login,
      register,
      logout,
      refreshProfile,
      can,
      getModuleLevel,
    }),
    [
      user,
      adminUser,
      unifiedSession,
      departments,
      permissions,
      isSuperAdmin,
      isPrimarySuperAdmin,
      isGlobalSuperAdmin,
      hasVivexaAccess,
      hasVitAccess,
      isDeactivated,
      loading,
      login,
      register,
      logout,
      refreshProfile,
      can,
      getModuleLevel,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
