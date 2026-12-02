"use client";

import { useState } from "react";
import type { PublicClientLogo } from "@/lib/client-logos";

interface LogoMarqueeProps {
  logos?: PublicClientLogo[];
}

function LogoImageItem({ logo }: { logo: PublicClientLogo }) {
  const [failed, setFailed] = useState(false);

  if (failed) return null;

  const content = (
    <div className="relative flex h-8 w-auto shrink-0 items-center justify-center opacity-45 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0 motion-safe:hover:scale-105 md:h-11">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logo.logoUrl}
        alt={logo.altText || `${logo.name} logo`}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-auto max-w-[140px] max-h-8 md:max-h-11 object-contain"
      />
    </div>
  );

  if (logo.websiteUrl) {
    return (
      <a
        href={logo.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={logo.name}
        aria-label={`Visit ${logo.name}`}
        className="inline-block"
      >
        {content}
      </a>
    );
  }

  return content;
}

export default function LogoMarquee({ logos = [] }: LogoMarqueeProps) {
  if (!logos || logos.length === 0) {
    return (
      <div className="py-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
          Empowering ambitious founders and B2B tech companies globally
        </p>
      </div>
    );
  }

  // Multiply logos array if few items to ensure seamless loop
  const displayItems =
    logos.length < 5
      ? [...logos, ...logos, ...logos, ...logos]
      : logos;

  return (
    <div className="logo-marquee relative flex w-full overflow-hidden [mask-image:_linear-gradient(to_right,transparent_0,_black_24px,_black_calc(100%-24px),transparent_100%)] md:[mask-image:_linear-gradient(to_right,transparent_0,_black_128px,_black_calc(100%-128px),transparent_100%)]">
      <div className="flex w-max animate-infinite-scroll items-center">
        {[0, 1].map((set) => (
          <div
            key={set}
            className="flex items-center gap-8 px-4 md:gap-16 md:px-8"
          >
            {displayItems.map((logo, index) => (
              <LogoImageItem
                key={`${set}-${logo.id || logo.name}-${index}`}
                logo={logo}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
