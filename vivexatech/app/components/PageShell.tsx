import type { ReactNode } from "react";
import Header from "./Header";
import Footer from "./Footer";
import type { PublicCountry } from "@/lib/countries";

interface PageShellProps {
  children: ReactNode;
  country?: PublicCountry;
  countries?: PublicCountry[];
}

export default function PageShell({
  children,
  country,
  countries = [],
}: PageShellProps) {
  return (
    <>
      <Header
        countries={countries}
        currentCountrySlug={country?.slug}
      />
      {children}
      <Footer
        countries={countries}
        currentCountrySlug={country?.slug}
        contactInfo={country?.contactInfo}
      />
    </>
  );
}
