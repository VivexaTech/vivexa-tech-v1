import type { NextRequest } from "next/server";

export class ApiAuthError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiAuthError";
  }
}

export function extractBearerToken(request: NextRequest): string {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new ApiAuthError(401, "Unauthorized: Missing bearer token.");
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiAuthError(401, "Unauthorized: Empty bearer token.");
  }
  return token;
}

export function getApiErrorResponsePayload(
  err: unknown,
  fallbackMessage = "Request failed",
): { status: number; error: string; code?: string } {
  if (err instanceof ApiAuthError) {
    return { status: err.status, error: err.message, code: err.code };
  }
  const message = err instanceof Error ? err.message : fallbackMessage;
  if (message.startsWith("Unauthorized")) {
    return { status: 401, error: message };
  }
  if (message.startsWith("Forbidden")) {
    return { status: 403, error: message };
  }
  if (message.startsWith("Server configuration error")) {
    return { status: 503, error: message };
  }
  return { status: 500, error: message || fallbackMessage };
}
