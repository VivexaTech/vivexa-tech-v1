import type { UnifiedSessionInfo } from "@/types/unified-auth";
import { signInWithCustomToken, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { getClientAuth, isVivexaFirebaseConfigured } from "@/lib/firebase/client";
import { getVitAuth, isVitFirebaseConfigured } from "@/lib/vit/firebase";

export const UNIFIED_SESSION_EVENT = "vivexa-unified-session-changed";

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

export async function syncUnifiedSessionWithToken(
  idToken: string,
  cacheKey?: string,
): Promise<{ session: UnifiedSessionInfo | null; serverConfigured: boolean }> {
  const dedupeKey = cacheKey || idToken.slice(-24);
  if (inFlightSync && inFlightSync.key === dedupeKey) {
    return inFlightSync.promise;
  }

  const run = (async () => {
    const res = await fetch("/api/auth/unified-session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ token: idToken }),
    });

    if (res.status === 503) {
      return { session: null, serverConfigured: false };
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Unable to verify unified organization access.");
    }

    const session = data as UnifiedSessionInfo;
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

  let lastError: unknown = null;
  let signedInOrg: "vivexa" | "vit" | null = null;
  let idToken: string | null = null;

  for (const org of order) {
    if (org === "vivexa" && !isVivexaFirebaseConfigured()) continue;
    if (org === "vit" && !isVitFirebaseConfigured()) continue;

    try {
      const auth = org === "vivexa" ? getClientAuth() : getVitAuth();
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      idToken = await cred.user.getIdToken(true);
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
    const syncResult = await syncUnifiedSessionWithToken(idToken, normalizedEmail);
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
