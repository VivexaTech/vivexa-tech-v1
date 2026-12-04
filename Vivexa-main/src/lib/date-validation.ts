export function parseStrictYmdDate(value?: string | null): Date | null {
  const clean = String(value || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return null;
  }
  const [y, m, d] = clean.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() + 1 !== m ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function validateStudentDob(value?: string | null): {
  valid: boolean;
  normalized: string | null;
  error?: string;
} {
  const clean = String(value || "").trim();
  if (!clean) {
    return { valid: true, normalized: null };
  }
  const dt = parseStrictYmdDate(clean);
  if (!dt) {
    return {
      valid: false,
      normalized: null,
      error: "Date of birth must be a valid date in YYYY-MM-DD format.",
    };
  }
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  if (dt > todayUtc) {
    return {
      valid: false,
      normalized: null,
      error: "Date of birth cannot be in the future.",
    };
  }
  const minYear = 1920;
  if (dt.getUTCFullYear() < minYear) {
    return {
      valid: false,
      normalized: null,
      error: "Date of birth year is out of valid range.",
    };
  }
  return { valid: true, normalized: clean };
}

export function formatReadableDateSafe(value?: string | null): string {
  const clean = String(value || "").trim();
  if (!clean) return "";
  const ymd = parseStrictYmdDate(clean);
  if (ymd) {
    return ymd.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  const dt = new Date(clean);
  if (Number.isNaN(dt.getTime())) return clean;
  return dt.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
