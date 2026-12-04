import PageShell from "../components/PageShell";
import PageHero from "../components/PageHero";

function Skeleton({ className }: { className: string }) {
  return (
    <div
      className={`animate-pulse rounded-2xl bg-ink/8 ${className}`}
      aria-hidden="true"
    />
  );
}

export default function TeamLoading() {
  return (
    <PageShell>
      <main id="main">
        <PageHero
          eyebrow="Our team"
          title="The people behind the work."
          description="Loading studio profiles."
        />
        <section className="bg-background px-4 py-16 md:px-8 md:py-20 lg:px-10">
          <div className="mx-auto max-w-site space-y-12">
            <Skeleton className="h-[28rem] rounded-[2rem]" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="flex flex-row items-start gap-3.5 rounded-2xl border border-ink/8 bg-white p-3.5 sm:flex-col sm:items-stretch sm:gap-0"
                >
                  <Skeleton className="aspect-[4/5] w-24 shrink-0 rounded-xl sm:aspect-square sm:w-full" />
                  <div className="flex-1 space-y-2.5 sm:pt-3.5">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3.5 w-1/2" />
                    <Skeleton className="mt-3 h-7 w-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </PageShell>
  );
}
