import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { buildBreadcrumbSchema, sanitizeJsonLd } from "@/lib/seo";

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export default function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const fullItems: BreadcrumbItem[] = [
    { name: "Home", url: "/" },
    ...items,
  ];

  const jsonLd = buildBreadcrumbSchema(fullItems);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: sanitizeJsonLd(jsonLd),
        }}
      />
      <nav aria-label="Breadcrumb" className="py-3 px-1 text-sm text-slate-500">
        <ol className="flex flex-wrap items-center gap-1.5 md:gap-2">
          {fullItems.map((item, index) => {
            const isLast = index === fullItems.length - 1;
            return (
              <li key={item.url} className="flex items-center gap-1.5 md:gap-2">
                {index > 0 && (
                  <ChevronRight size={14} className="text-slate-400 shrink-0" aria-hidden="true" />
                )}
                {isLast ? (
                  <span
                    className="font-semibold text-blue-600 truncate max-w-[200px] md:max-w-none"
                    aria-current="page"
                  >
                    {item.name}
                  </span>
                ) : (
                  <Link
                    href={item.url}
                    className="hover:text-blue-600 transition-colors flex items-center gap-1"
                  >
                    {index === 0 && <Home size={14} className="shrink-0" />}
                    <span>{item.name}</span>
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
