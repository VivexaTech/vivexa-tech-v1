/**
 * Country-aware navigation and routing utilities.
 */

export const DEFAULT_COUNTRY_SLUG = "in";

/**
 * Normalizes an internal path to include the country prefix when browsing an international version.
 * - For India ("in", empty, or undefined), returns the root path (e.g. "/about").
 * - For other countries ("uk", "us", etc.), returns "/{countrySlug}{path}" (e.g. "/uk/about").
 * - External URLs (http, https, mailto, tel, anchor) are returned untouched.
 */
export function localizeHref(path: string, countrySlug?: string): string {
  if (!path) return "/";

  // Retain external protocols and anchor links
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("mailto:") ||
    path.startsWith("tel:") ||
    path.startsWith("#")
  ) {
    return path;
  }

  const normalizedCountry = countrySlug?.trim()?.toLowerCase() || DEFAULT_COUNTRY_SLUG;
  if (normalizedCountry === DEFAULT_COUNTRY_SLUG) {
    return path.startsWith("/") ? path : `/${path}`;
  }

  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (cleanPath === "/") {
    return `/${normalizedCountry}`;
  }

  return `/${normalizedCountry}${cleanPath}`;
}

/**
 * Extracts the base path without the country prefix.
 * Examples:
 *   "/uk/about" -> "/about"
 *   "/uk" -> "/"
 *   "/services/web-dev" -> "/services/web-dev"
 *   "/us/services/web-dev" -> "/services/web-dev"
 *   "/" -> "/"
 */
export function stripCountryPrefix(
  pathname: string,
  knownCountrySlugs: string[] = ["uk", "us", "ca", "au", "in"],
): string {
  if (!pathname || pathname === "/") return "/";

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return "/";

  const first = segments[0].toLowerCase();
  if (knownCountrySlugs.includes(first) || (first.length === 2 && !first.includes("."))) {
    const remaining = segments.slice(1);
    return remaining.length === 0 ? "/" : `/${remaining.join("/")}`;
  }

  return pathname.startsWith("/") ? pathname : `/${pathname}`;
}
