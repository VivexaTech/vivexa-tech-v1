import crypto from "node:crypto";
import type { Auth, DecodedIdToken } from "firebase-admin/auth";
import {
  getAdminAuth as getVivexaAdminAuth,
  getVivexaAdminProjectId,
  isVivexaAdminConfigured,
} from "@/lib/firebase/admin";
import { getVivexaFirebaseProjectId } from "@/lib/firebase/client";
import {
  getAdminAuth as getVitAdminAuth,
  getVitAdminProjectId,
  isAdminConfigured as isVitAdminConfigured,
} from "@/lib/vit/firebaseAdmin";
import { getVitFirebaseProjectId } from "@/lib/vit/firebase";
import { ApiAuthError } from "@/lib/firebase/api-auth-error";

export type TokenProjectSource = "vivexa" | "vit";

const SECURE_TOKEN_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const CLOCK_SKEW_SECONDS = 300;
const FALLBACK_CERT_TTL_MS = 5 * 60 * 1000;

let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null =
  null;

function getVivexaClientApiKey(): string | null {
  return (
    process.env.NEXT_PUBLIC_VIVEXA_FIREBASE_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ||
    null
  );
}

function getVitClientApiKey(): string | null {
  return process.env.NEXT_PUBLIC_VIT_FIREBASE_API_KEY?.trim() || null;
}

function getProjectIdentifiers(source: TokenProjectSource): string[] {
  if (source === "vivexa") {
    return Array.from(
      new Set(
        [getVivexaAdminProjectId(), getVivexaFirebaseProjectId()].filter(
          (v): v is string => Boolean(v),
        ),
      ),
    );
  }
  return Array.from(
    new Set(
      [getVitAdminProjectId(), getVitFirebaseProjectId()].filter(
        (v): v is string => Boolean(v),
      ),
    ),
  );
}

function extractJwtClaimsHint(token: string): { aud?: string; iss?: string } {
  const parts = token.split(".");
  if (parts.length !== 3) return {};
  try {
    const payload = JSON.parse(
      Buffer.from(parts[1]!, "base64url").toString("utf8"),
    ) as Record<string, unknown>;
    return {
      aud: typeof payload.aud === "string" ? payload.aud : undefined,
      iss: typeof payload.iss === "string" ? payload.iss : undefined,
    };
  } catch {
    return {};
  }
}

function detectHintedSource(token: string): TokenProjectSource | null {
  const { aud, iss } = extractJwtClaimsHint(token);
  const vivexaIds = getProjectIdentifiers("vivexa");
  const vitIds = getProjectIdentifiers("vit");

  if (
    (aud && vitIds.includes(aud)) ||
    (iss && vitIds.some((id) => iss === `https://securetoken.google.com/${id}`))
  ) {
    return "vit";
  }

  if (
    (aud && vivexaIds.includes(aud)) ||
    (iss &&
      vivexaIds.some((id) => iss === `https://securetoken.google.com/${id}`))
  ) {
    return "vivexa";
  }

  return null;
}

function extractFirebaseErrorCode(err: unknown): string {
  if (typeof err === "object" && err !== null && "code" in err) {
    return String((err as { code?: unknown }).code || "");
  }
  return "";
}

function parseMaxAgeMs(cacheControlHeader: string | null): number {
  if (!cacheControlHeader) return FALLBACK_CERT_TTL_MS;
  const match = cacheControlHeader.match(/max-age=(\d+)/i);
  if (!match) return FALLBACK_CERT_TTL_MS;
  const seconds = Number(match[1]);
  return Number.isFinite(seconds) && seconds > 0
    ? seconds * 1000
    : FALLBACK_CERT_TTL_MS;
}

async function fetchGooglePublicCerts(
  forceRefresh = false,
): Promise<Record<string, string>> {
  if (!forceRefresh && cachedCerts && cachedCerts.expiresAt > Date.now()) {
    return cachedCerts.certs;
  }

  const response = await fetch(SECURE_TOKEN_CERTS_URL, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Google public certificate fetch returned ${response.status}`);
  }
  const certs = (await response.json()) as Record<string, string>;
  if (!certs || typeof certs !== "object") {
    throw new Error("Invalid Google public certificate payload");
  }
  cachedCerts = {
    certs,
    expiresAt: Date.now() + parseMaxAgeMs(response.headers.get("cache-control")),
  };
  return certs;
}

async function verifyJwtWithGooglePublicCerts(
  token: string,
  expectedProjectId: string,
): Promise<DecodedIdToken> {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new ApiAuthError(401, "Unauthorized: Malformed session token.", "TOKEN_INVALID");
  }

  const [rawHeader, rawPayload, rawSignature] = parts as [string, string, string];
  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;

  try {
    header = JSON.parse(
      Buffer.from(rawHeader, "base64url").toString("utf8"),
    ) as Record<string, unknown>;
    payload = JSON.parse(
      Buffer.from(rawPayload, "base64url").toString("utf8"),
    ) as Record<string, unknown>;
  } catch {
    throw new ApiAuthError(401, "Unauthorized: Unable to decode session token.", "TOKEN_INVALID");
  }

  const kid = typeof header.kid === "string" ? header.kid : "";
  if (header.alg !== "RS256" || !kid) {
    throw new ApiAuthError(401, "Unauthorized: Invalid session token header.", "TOKEN_INVALID");
  }

  let certs = await fetchGooglePublicCerts(false);
  let certPem = certs[kid];
  if (!certPem) {
    certs = await fetchGooglePublicCerts(true);
    certPem = certs[kid];
  }
  if (!certPem) {
    throw new ApiAuthError(
      401,
      "Unauthorized: Session token key ID does not match a known Firebase certificate.",
      "TOKEN_INVALID",
    );
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${rawHeader}.${rawPayload}`);
  const signatureValid = verifier.verify(
    certPem,
    Buffer.from(rawSignature, "base64url"),
  );
  if (!signatureValid) {
    throw new ApiAuthError(401, "Unauthorized: Invalid session token signature.", "TOKEN_INVALID");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const exp = typeof payload.exp === "number" ? payload.exp : 0;
  const iat = typeof payload.iat === "number" ? payload.iat : 0;
  const authTime = typeof payload.auth_time === "number" ? payload.auth_time : 0;
  const sub = typeof payload.sub === "string" ? payload.sub : "";
  const aud = typeof payload.aud === "string" ? payload.aud : "";
  const iss = typeof payload.iss === "string" ? payload.iss : "";

  if (!exp || exp <= nowSec) {
    throw new ApiAuthError(
      401,
      "Unauthorized: Session token has expired.",
      "TOKEN_EXPIRED",
    );
  }
  if (iat > nowSec + CLOCK_SKEW_SECONDS) {
    throw new ApiAuthError(
      401,
      "Unauthorized: Session token issued-at timestamp is invalid.",
      "TOKEN_INVALID",
    );
  }
  if (authTime && authTime > nowSec + CLOCK_SKEW_SECONDS) {
    throw new ApiAuthError(
      401,
      "Unauthorized: Session token auth_time claim is invalid.",
      "TOKEN_INVALID",
    );
  }
  if (aud !== expectedProjectId) {
    throw new ApiAuthError(
      401,
      `Unauthorized: Session token audience mismatch (expected ${expectedProjectId}).`,
      "TOKEN_AUDIENCE_MISMATCH",
    );
  }
  if (iss !== `https://securetoken.google.com/${expectedProjectId}`) {
    throw new ApiAuthError(
      401,
      `Unauthorized: Session token issuer mismatch for ${expectedProjectId}.`,
      "TOKEN_AUDIENCE_MISMATCH",
    );
  }
  if (!sub || sub.length > 128) {
    throw new ApiAuthError(
      401,
      "Unauthorized: Session token is missing subject claim.",
      "TOKEN_INVALID",
    );
  }

  return {
    ...(payload as unknown as DecodedIdToken),
    uid: sub,
    sub,
  };
}

async function verifyLiveSessionWithIdentityToolkit(
  token: string,
  apiKey: string,
  expectedUid: string,
): Promise<{ email?: string; displayName?: string }> {
  let response: Response;
  try {
    response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
        cache: "no-store",
      },
    );
  } catch (err) {
    throw new ApiAuthError(
      503,
      `Server configuration error: Unable to reach Firebase Auth verification endpoint (${err instanceof Error ? err.message : "network error"}).`,
      "VERIFICATION_UNAVAILABLE",
    );
  }

  const data = (await response.json().catch(() => ({}))) as {
    error?: { message?: string };
    users?: Array<{
      localId?: string;
      email?: string;
      displayName?: string;
      disabled?: boolean;
      validSince?: string;
    }>;
  };

  if (!response.ok) {
    const errMsg = String(data.error?.message || "");
    if (errMsg.includes("USER_DISABLED")) {
      throw new ApiAuthError(
        403,
        "Forbidden: This administrator account has been disabled.",
        "ACCOUNT_DISABLED",
      );
    }
    if (errMsg.includes("TOKEN_EXPIRED")) {
      throw new ApiAuthError(
        401,
        "Unauthorized: Session token has expired.",
        "TOKEN_EXPIRED",
      );
    }
    if (errMsg.includes("INVALID_ID_TOKEN") || errMsg.includes("USER_NOT_FOUND")) {
      throw new ApiAuthError(
        401,
        "Unauthorized: Invalid or revoked session token.",
        "TOKEN_REVOKED",
      );
    }
    if (errMsg.includes("API_KEY_INVALID")) {
      throw new ApiAuthError(
        503,
        "Server configuration error: Firebase Web API key is invalid.",
        "CONFIG_MISSING",
      );
    }
    throw new ApiAuthError(
      503,
      `Server configuration error: Firebase session verification unavailable (${errMsg || response.status}).`,
      "VERIFICATION_UNAVAILABLE",
    );
  }

  const user = Array.isArray(data.users) ? data.users[0] : undefined;
  if (!user || user.localId !== expectedUid) {
    throw new ApiAuthError(
      401,
      "Unauthorized: Invalid or revoked session token.",
      "TOKEN_REVOKED",
    );
  }
  if (user.disabled) {
    throw new ApiAuthError(
      403,
      "Forbidden: This administrator account has been disabled.",
      "ACCOUNT_DISABLED",
    );
  }

  return {
    email: user.email,
    displayName: user.displayName,
  };
}

async function verifyWithAdminAuth(
  auth: Auth,
  token: string,
  source: TokenProjectSource,
  apiKey: string | null,
): Promise<DecodedIdToken> {
  try {
    return await auth.verifyIdToken(token, true);
  } catch (err) {
    const code = extractFirebaseErrorCode(err);
    const message = err instanceof Error ? err.message : "verification failed";

    if (code === "auth/user-disabled") {
      throw new ApiAuthError(
        403,
        "Forbidden: This administrator account has been disabled.",
        "ACCOUNT_DISABLED",
      );
    }
    if (code === "auth/id-token-revoked") {
      throw new ApiAuthError(
        401,
        "Unauthorized: Invalid or revoked session token.",
        "TOKEN_REVOKED",
      );
    }
    if (code === "auth/id-token-expired") {
      throw new ApiAuthError(
        401,
        "Unauthorized: Session token has expired.",
        "TOKEN_EXPIRED",
      );
    }
    if (code === "auth/user-not-found") {
      throw new ApiAuthError(
        401,
        "Unauthorized: Invalid or revoked session token.",
        "TOKEN_REVOKED",
      );
    }

    // Check whether JWT signature/claims pass without the service-account getUser() REST call
    let unrevokedDecoded: DecodedIdToken;
    try {
      unrevokedDecoded = await auth.verifyIdToken(token, false);
    } catch (unrevokedErr) {
      const unrevokedCode = extractFirebaseErrorCode(unrevokedErr);
      const unrevokedMsg =
        unrevokedErr instanceof Error ? unrevokedErr.message : message;

      if (unrevokedCode === "auth/id-token-expired") {
        throw new ApiAuthError(
          401,
          "Unauthorized: Session token has expired.",
          "TOKEN_EXPIRED",
        );
      }
      if (
        unrevokedMsg.includes('incorrect "aud"') ||
        unrevokedMsg.includes('incorrect "iss"')
      ) {
        throw new ApiAuthError(
          401,
          `Unauthorized: ${unrevokedMsg}`,
          "TOKEN_AUDIENCE_MISMATCH",
        );
      }
      throw new ApiAuthError(
        401,
        `Unauthorized: Invalid or revoked session token (${unrevokedMsg}).`,
        "TOKEN_INVALID",
      );
    }

    // JWT signature and claims are valid; verify live revocation/disabled via Identity Toolkit Web API
    if (apiKey) {
      const liveUser = await verifyLiveSessionWithIdentityToolkit(
        token,
        apiKey,
        unrevokedDecoded.sub,
      );
      return {
        ...unrevokedDecoded,
        email: unrevokedDecoded.email || liveUser.email,
        name: unrevokedDecoded.name || liveUser.displayName,
      };
    }

    throw new ApiAuthError(
      503,
      `Server configuration error: Unable to verify ${source.toUpperCase()} session revocation (${message}).`,
      "VERIFICATION_UNAVAILABLE",
    );
  }
}

async function verifyTokenForTarget(
  token: string,
  target: TokenProjectSource,
): Promise<{ decoded: DecodedIdToken; source: TokenProjectSource }> {
  const adminAuth =
    target === "vivexa"
      ? isVivexaAdminConfigured()
        ? getVivexaAdminAuth()
        : null
      : isVitAdminConfigured()
        ? getVitAdminAuth()
        : null;

  const apiKey =
    target === "vivexa" ? getVivexaClientApiKey() : getVitClientApiKey();

  if (adminAuth) {
    const decoded = await verifyWithAdminAuth(adminAuth, token, target, apiKey);
    return { decoded, source: target };
  }

  const projectId = getProjectIdentifiers(target)[0];
  if (!projectId || !apiKey) {
    throw new ApiAuthError(
      503,
      `Server configuration error: ${target === "vivexa" ? "Vivexa" : "VIT"} Firebase configuration is incomplete.`,
      "CONFIG_MISSING",
    );
  }

  const decoded = await verifyJwtWithGooglePublicCerts(token, projectId);
  const liveUser = await verifyLiveSessionWithIdentityToolkit(
    token,
    apiKey,
    decoded.sub,
  );

  return {
    source: target,
    decoded: {
      ...decoded,
      email: decoded.email || liveUser.email,
      name: decoded.name || liveUser.displayName,
    },
  };
}

export async function verifyFirebaseProjectToken(
  token: string,
  options: { allowVivexa?: boolean; allowVit?: boolean } = {
    allowVivexa: true,
    allowVit: true,
  },
): Promise<{ decoded: DecodedIdToken; source: TokenProjectSource }> {
  const allowVivexa = options.allowVivexa !== false;
  const allowVit = options.allowVit !== false;

  const hinted = detectHintedSource(token);

  if (hinted === "vit") {
    if (!allowVit) {
      throw new ApiAuthError(
        403,
        "Forbidden: Vivexa session token is required for this endpoint.",
        "WRONG_ORG_TOKEN",
      );
    }
    return verifyTokenForTarget(token, "vit");
  }

  if (hinted === "vivexa") {
    if (!allowVivexa) {
      throw new ApiAuthError(
        403,
        "Forbidden: VIT session token is required for this endpoint.",
        "WRONG_ORG_TOKEN",
      );
    }
    return verifyTokenForTarget(token, "vivexa");
  }

  const targets: TokenProjectSource[] = [];
  if (allowVivexa) targets.push("vivexa");
  if (allowVit) targets.push("vit");

  if (targets.length === 0) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Neither Firebase project is enabled for verification.",
      "CONFIG_MISSING",
    );
  }

  let lastAuthError: ApiAuthError | null = null;
  let hasConfiguredProject = false;

  for (const target of targets) {
    const projectIds = getProjectIdentifiers(target);
    const hasAdmin =
      target === "vivexa" ? isVivexaAdminConfigured() : isVitAdminConfigured();
    const hasFallback = Boolean(
      projectIds.length > 0 &&
        (target === "vivexa" ? getVivexaClientApiKey() : getVitClientApiKey()),
    );

    if (!hasAdmin && !hasFallback) {
      continue;
    }

    hasConfiguredProject = true;
    try {
      return await verifyTokenForTarget(token, target);
    } catch (err) {
      if (err instanceof ApiAuthError) {
        if (err.code === "TOKEN_AUDIENCE_MISMATCH") {
          lastAuthError = err;
          continue;
        }
        throw err;
      }
      throw err;
    }
  }

  if (!hasConfiguredProject) {
    throw new ApiAuthError(
      503,
      "Server configuration error: Neither Firebase Admin SDK nor project verification config is available.",
      "CONFIG_MISSING",
    );
  }

  throw (
    lastAuthError ||
    new ApiAuthError(
      401,
      "Unauthorized: Invalid or revoked session token.",
      "TOKEN_INVALID",
    )
  );
}
