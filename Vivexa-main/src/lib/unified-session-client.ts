import type { UnifiedSessionInfo } from "@/types/unified-auth";
import { signInWithCustomToken, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { getClientAuth, isVivexaFirebaseConfigured } from "@/lib/firebase/client";
import { getVitAuth, isVitFirebaseConfigured } from "@/lib/vit/firebase";

export const UNIFIED_SESSION_EVENT = "vivexa-unified-session-changed";

export class SessionAuthError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "SessionAuthError";
  }
}

let cachedUnifiedSession: UnifiedSessionInfo | null = null;
let inFlightSync: { key: string; promise: Promise<{ session: UnifiedSessionInfo | null; serverConfigured: boolean }> } | null = null;

export function getCachedUnifiedSession(): UnifiedSessionInfo | null {
  return cachedUnifiedSession;
}

export function setCachedUnifiedSession(next: UnifiedSessionInfo | null) {
  cachedUnifiedSession = next;
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<UnifiedSessionInfo | null>(UNIFIED_SESSION_EVENT, {
        detail: next,
      }),
    );
  }
}

export async function getAnyFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  if (isVivexaFirebaseConfigured()) {
    const vivexaUser = getClientAuth().currentUser;
    if (vivexaUser) {
      return vivexaUser.getIdToken(forceRefresh);
    }
  }
  if (isVitFirebaseConfigured()) {
    const vitUser = getVitAuth().currentUser;
    if (vitUser) {
      return vitUser.getIdToken(forceRefresh);
    }
  }
  return null;
}

async function postUnifiedSessionToken(token: string) {
  const res = await fetch("/api/auth/unified-session", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ token }),
    cache: "no-store",
  });

  if (res.status === 503) {
    return {
      ok: true as const,
      session: null,
      serverConfigured: false,
    };
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    return {
      ok: false as const,
      status: res.status,
      error:
        typeof data.error === "string" && data.error
          ? data.error
          : "Unable to verify unified organization access.",
      code: typeof data.code === "string" ? data.code : undefined,
    };
  }

  return {
    ok: true as const,
    session: data as unknown as UnifiedSessionInfo,
    serverConfigured: true,
  };
}

export async function syncUnifiedSessionWithToken(
  idToken: string,
  cacheKey?: string,
  refreshToken?: () => Promise<string | null>,
): Promise<{ session: UnifiedSessionInfo | null; serverConfigured: boolean }> {
  const dedupeKey = cacheKey || idToken.slice(-24);
  if (inFlightSync && inFlightSync.key === dedupeKey) {
    return inFlightSync.promise;
  }

  const run = (async () => {
    let result = await postUnifiedSessionToken(idToken);

    if (!result.ok && result.status === 401 && refreshToken) {
      const freshToken = await refreshToken().catch(() => null);
      if (freshToken && freshToken !== idToken) {
        result = await postUnifiedSessionToken(freshToken);
      }
    }

    if (!result.ok) {
      throw new SessionAuthError(result.status, result.error, result.code);
    }

    if (!result.session) {
      return { session: null, serverConfigured: false };
    }

    const session = result.session;
    setCachedUnifiedSession(session);

    if (
      session.customTokens?.vivexa &&
      isVivexaFirebaseConfigured() &&
      getClientAuth().currentUser?.email?.toLowerCase() !== session.email
    ) {
      await signInWithCustomToken(getClientAuth(), session.customTokens.vivexa);
    }

    if (
      session.customTokens?.vit &&
      isVitFirebaseConfigured() &&
      getVitAuth().currentUser?.email?.toLowerCase() !== session.email
    ) {
      await signInWithCustomToken(getVitAuth(), session.customTokens.vit);
    }

    return { session, serverConfigured: true };
  })();

  inFlightSync = { key: dedupeKey, promise: run };
  try {
    return await run;
  } finally {
    if (inFlightSync?.promise === run) {
      inFlightSync = null;
    }
  }
}

export async function signInUnifiedWithPassword(
  email: string,
  password: string,
  preferredOrg: "vivexa" | "vit" = "vivexa",
): Promise<{
  session: UnifiedSessionInfo | null;
  serverConfigured: boolean;
  signedInOrg: "vivexa" | "vit";
}> {
  const normalizedEmail = email.trim().toLowerCase();
  const order: ("vivexa" | "vit")[] =
    preferredOrg === "vit" ? ["vit", "vivexa"] : ["vivexa", "vit"];

  // Clear any leftover session for a different account before signing in
  const cleanupOps: Promise<unknown>[] = [];
  if (
    isVivexaFirebaseConfigured() &&
    getClientAuth().currentUser &&
    getClientAuth().currentUser?.email?.toLowerCase() !== normalizedEmail
  ) {
    cleanupOps.push(signOut(getClientAuth()));
  }
  if (
    isVitFirebaseConfigured() &&
    getVitAuth().currentUser &&
    getVitAuth().currentUser?.email?.toLowerCase() !== normalizedEmail
  ) {
    cleanupOps.push(signOut(getVitAuth()));
  }
  if (cleanupOps.length > 0) {
    setCachedUnifiedSession(null);
    await Promise.allSettled(cleanupOps);
  }

  let lastError: unknown = null;
  let signedInOrg: "vivexa" | "vit" | null = null;
  let idToken: string | null = null;
  let refreshSignedInToken: (() => Promise<string | null>) | undefined;

  for (const org of order) {
    if (org === "vivexa" && !isVivexaFirebaseConfigured()) continue;
    if (org === "vit" && !isVitFirebaseConfigured()) continue;

    try {
      const auth = org === "vivexa" ? getClientAuth() : getVitAuth();
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      idToken = await cred.user.getIdToken(true);
      refreshSignedInToken = () => cred.user.getIdToken(true);
      signedInOrg = org;
      break;
    } catch (err) {
      lastError = err;
    }
  }

  if (!idToken || !signedInOrg) {
    throw lastError instanceof Error
      ? lastError
      : new Error("Invalid email or password.");
  }

  try {
    const syncResult = await syncUnifiedSessionWithToken(
      idToken,
      normalizedEmail,
      refreshSignedInToken,
    );
    return { ...syncResult, signedInOrg };
  } catch (err) {
    await signOutUnified();
    throw err;
  }
}

export async function signOutUnified(): Promise<void> {
  inFlightSync = null;
  setCachedUnifiedSession(null);
  const ops: Promise<unknown>[] = [];
  if (isVivexaFirebaseConfigured() && getClientAuth().currentUser) {
    ops.push(signOut(getClientAuth()));
  }
  if (isVitFirebaseConfigured() && getVitAuth().currentUser) {
    ops.push(signOut(getVitAuth()));
  }
  await Promise.allSettled(ops);
}
