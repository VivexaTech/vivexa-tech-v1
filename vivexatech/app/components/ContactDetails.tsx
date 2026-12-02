import { CONTACT } from "@/lib/site";
import type { CountryContactInfo } from "@/lib/countries";

interface ContactDetailsProps {
  compact?: boolean;
  contactInfo?: CountryContactInfo;
  countryName?: string;
}

export default function ContactDetails({
  compact = false,
  contactInfo,
  countryName,
}: ContactDetailsProps) {
  const phoneDisplay = contactInfo?.phoneDisplay || CONTACT.phoneDisplay;
  const phoneHref = contactInfo?.phoneHref || CONTACT.phoneHref;
  const email = contactInfo?.email || CONTACT.email;
  const emailHref = contactInfo?.emailHref || CONTACT.emailHref;
  const addressLines =
    contactInfo?.officeAddress && contactInfo.officeAddress.length > 0
      ? contactInfo.officeAddress
      : CONTACT.addressLines;
  const mapsUrl = contactInfo?.mapsUrl || CONTACT.mapsUrl;
  const mapsLabel = contactInfo?.mapsLabel || CONTACT.mapsLabel;
  const officeLabel = countryName
    ? `${countryName} Client Desk`
    : "Gurugram office";

  return (
    <address className="not-italic">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
        {officeLabel}
      </p>
      <div className={compact ? "mt-3 space-y-1.5" : "mt-4 space-y-2"}>
        {phoneDisplay ? (
          <p>
            <a
              href={phoneHref}
              className="font-semibold text-ink underline-offset-4 hover:underline"
            >
              {phoneDisplay}
            </a>
          </p>
        ) : null}
        <p>
          <a
            href={emailHref}
            className="text-ink underline-offset-4 hover:underline"
          >
            {email}
          </a>
        </p>
        <div className="leading-relaxed text-muted">
          {addressLines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </div>
        {contactInfo?.serviceNote ? (
          <p className="text-xs text-muted/90 font-medium italic pt-1">
            {contactInfo.serviceNote}
          </p>
        ) : null}
        {mapsUrl ? (
          <p className="pt-1">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-ink underline-offset-4 hover:underline"
            >
              {mapsLabel}
            </a>
          </p>
        ) : null}
      </div>
    </address>
  );
}
