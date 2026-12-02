import type { CountryGoogleReviews } from "@/lib/countries";

interface GoogleReviewsBadgeProps {
  reviews?: CountryGoogleReviews;
  variant?: "pill" | "card";
  className?: string;
}

export default function GoogleReviewsBadge({
  reviews,
  variant = "pill",
  className = "",
}: GoogleReviewsBadgeProps) {
  if (!reviews || !reviews.enabled) {
    return null;
  }

  const destination =
    reviews.reviewDestinationUrl || "https://maps.app.goo.gl/GmhAVRH4byHbsqpC6";
  const rating = reviews.rating > 0 ? reviews.rating.toFixed(1) : "5.0";
  const reviewCount = reviews.reviewCount || 38;
  const label = reviews.displayLabel || `${rating} ★ on Google Reviews`;

  if (variant === "card") {
    return (
      <aside
        aria-label="Google Customer Reviews"
        className={`rounded-2xl border border-ink/8 bg-white p-5 shadow-sm transition-all hover:border-ink/20 hover:shadow-md ${className}`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <GoogleLogo />
            <div>
              <p className="font-heading text-sm font-semibold text-ink">
                Google Reviews
              </p>
              <p className="text-[11px] text-muted">
                {reviews.profileName || "Vivexa Tech"}
              </p>
            </div>
          </div>
          <a
            href={destination}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-ink underline-offset-4 hover:bg-ink hover:text-white transition-colors"
          >
            Read reviews
          </a>
        </div>

        <div className="mt-3 flex items-center gap-2 border-t border-ink/6 pt-3">
          <span className="font-heading text-lg font-bold text-ink">{rating}</span>
          <div className="flex items-center text-amber-400">
            {[0, 1, 2, 3, 4].map((i) => (
              <svg
                key={i}
                className="h-4 w-4 fill-current"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
          <span className="text-xs text-muted">
            ({reviewCount} verified review{reviewCount === 1 ? "" : "s"})
          </span>
        </div>

        {reviews.note ? (
          <p className="mt-2 text-[11px] leading-relaxed text-muted/80">
            {reviews.note}
          </p>
        ) : null}
      </aside>
    );
  }

  // Pill variant
  return (
    <a
      href={destination}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} - Read Google Reviews`}
      className={`inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${className}`}
    >
      <GoogleLogo className="h-4 w-4" />
      <span className="font-semibold text-white">{rating}</span>
      <div className="flex items-center text-amber-400">
        {[0, 1, 2, 3, 4].map((i) => (
          <svg
            key={i}
            className="h-3 w-3 fill-current"
            viewBox="0 0 20 20"
            aria-hidden="true"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}
      </div>
      <span className="hidden sm:inline text-white/80">({reviewCount})</span>
      <span className="text-white/40">·</span>
      <span className="text-white/90">Google Reviews</span>
    </a>
  );
}

function GoogleLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3h3.86c2.26-2.09 3.685-5.17 3.685-9.09z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.26v3.09C3.26 21.3 7.35 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.26C.46 8.23 0 10.06 0 12s.46 3.77 1.26 5.38l4.01-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.7 1.26 6.62l4.01 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}
