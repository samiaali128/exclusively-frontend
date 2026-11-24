import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

export function PageHeader({
  eyebrow,
  title,
  children,
  breadcrumbs,
  image,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  /** Optional picture shown in an arch on large screens (e.g. a category cover). */
  image?: { url: string; alt: string };
}) {
  return (
    <header className="soft-surface topo-dark relative overflow-hidden border-b border-ink/10">
      <div className="absolute -top-20 -right-10 size-64 rounded-full border border-moss/10" aria-hidden />
      <div className="absolute -right-24 top-10 size-80 rounded-full border border-moss/10" aria-hidden />
      {!image && (
      <span
        className="pointer-events-none absolute -right-4 -bottom-6 hidden text-[9rem] leading-none font-bold tracking-tighter text-moss/[0.06] uppercase select-none lg:block xl:text-[12rem]"
        aria-hidden
      >
        {title.split(" ")[0]}
      </span>
      )}
      <div className="container-page relative py-12 sm:py-16">
        {image && (
          <div className="absolute right-6 bottom-0 hidden h-[92%] w-56 overflow-hidden rounded-t-full bg-parchment shadow-xl ring-1 ring-ink/10 lg:block">
            <Image src={image.url} alt={image.alt} fill priority sizes="224px" className="object-cover" />
          </div>
        )}
        {breadcrumbs && (
          <nav aria-label="Breadcrumb" className="mb-5 text-sm text-stone">
            <ol className="flex flex-wrap items-center gap-1">
              <li>
                <Link href="/" className="hover:text-ink">Home</Link>
              </li>
              {breadcrumbs.map((b) => (
                <li key={b.label} className="flex items-center gap-1">
                  <ChevronRight className="size-3.5" aria-hidden />
                  {b.href ? (
                    <Link href={b.href} className="hover:text-ink">{b.label}</Link>
                  ) : (
                    <span aria-current="page" className="text-ink">{b.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="animate-fade-up mt-2 text-4xl sm:text-5xl">{title}</h1>
        {children && <div className="mt-4 max-w-2xl text-lg leading-relaxed text-stone">{children}</div>}
      </div>
    </header>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-ink/20 bg-white px-6 py-16 text-center">
      <p className="text-xl font-semibold">{title}</p>
      {children && <div className="mt-2 text-sm text-stone">{children}</div>}
    </div>
  );
}
