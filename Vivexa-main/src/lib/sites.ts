export type WebsiteKey = "vit" | "vivexa";
export type AdminScope = "overview" | WebsiteKey | "global-settings";

export interface WebsiteDefinition {
  id: WebsiteKey;
  label: string;
  shortName: string;
  domain: string;
  description: string;
  dashboardPath: string;
  loginPath: string;
  settingsPath: string;
  firebaseLabel: string;
  accentClass: string;
  badgeClass: string;
}

export const WEBSITES: Record<WebsiteKey, WebsiteDefinition> = {
  vit: {
    id: "vit",
    label: "Website 1 · Vivexa Institute",
    shortName: "Vivexa Institute (VIT)",
    domain: "vit.vivexatech.in",
    description:
      "Education ERP, students, admissions, fees, courses, live classes, tests, attendance, and certificates.",
    dashboardPath: "/secure-admin",
    loginPath: "/secure-admin/login",
    settingsPath: "/secure-admin/settings",
    firebaseLabel: "VIT Firebase Project",
    accentClass: "text-[#6C3CE9]",
    badgeClass: "bg-[#EDE7FF] text-[#6C3CE9] border-[#6C3CE9]/20",
  },
  vivexa: {
    id: "vivexa",
    label: "Website 2 · Vivexa Tech",
    shortName: "Vivexa Tech",
    domain: "www.vivexatech.in",
    description:
      "Agency workforce, employee ID cards, portfolio projects, services, countries, client logos, careers, and blog.",
    dashboardPath: "/dashboard",
    loginPath: "/login",
    settingsPath: "/users",
    firebaseLabel: "Vivexa Tech Firebase Project",
    accentClass: "text-teal-700",
    badgeClass: "bg-emerald-50 text-teal-700 border-teal-700/20",
  },
};

export function resolveAdminScope(pathname: string): AdminScope {
  if (pathname === "/global-settings" || pathname.startsWith("/global-settings/")) {
    return "global-settings";
  }
  if (pathname === "/secure-admin" || pathname.startsWith("/secure-admin/")) {
    return "vit";
  }
  if (pathname === "/" || pathname === "") {
    return "overview";
  }
  return "vivexa";
}
