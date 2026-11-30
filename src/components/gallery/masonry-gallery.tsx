"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";

export type GalleryItem = {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  title: string;
  /** Filter group, e.g. a category name or "Workshop". */
  group: string;
  /** Product page, when the photo belongs to a product. */
  href?: string;
};

export function MasonryGallery({ items, groups }: { items: GalleryItem[]; groups: string[] }) {
  const [active, setActive] = useState("All");
  const [open, setOpen] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  const visible = useMemo(() => (active === "All" ? items : items.filter((i) => i.group === active)), [items, active]);
  const count = visible.length;

  const close = useCallback(() => {
    setOpen(null);
    lastFocus.current?.focus();
  }, []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + count) % count)), [count]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, close, step]);

  const current = open !== null ? visible[open] : null;

  return (
    <>
      {groups.length > 0 && (
        <div role="group" aria-label="Filter photos" className="flex flex-wrap justify-center gap-2">
          {["All", ...groups].map((g) => {
            const on = g === active;
            return (
              <button
                key={g}
                type="button"
                aria-pressed={on}
                onClick={() => setActive(g)}
                className={
                  "cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors " +
                  (on
                    ? "border-moss bg-moss text-white shadow-md shadow-moss/25"
                    : "border-ink/10 bg-white text-charcoal hover:border-moss/40 hover:text-moss")
                }
              >
                {g}
              </button>
            );
          })}
        </div>
      )}

      <ul className="mt-10 columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4 [&>li]:mb-4">
        {visible.map((item, i) => (
          <li key={item.id} className="break-inside-avoid">
            <button
              type="button"
              onClick={(e) => {
                lastFocus.current = e.currentTarget;
                setOpen(i);
              }}
              aria-label={`Open photo: ${item.title}`}
              className="group relative block w-full cursor-zoom-in overflow-hidden rounded-2xl bg-parchment shadow-sm ring-1 ring-ink/5 transition-shadow duration-300 hover:shadow-xl hover:shadow-ink/15"
            >
              <Image
                src={item.src}
                alt={item.alt}
                width={item.width}
                height={item.height}
                loading={i < 6 ? "eager" : "lazy"}
                sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="h-auto w-full transition-transform duration-700 group-hover:scale-105"
              />
              <span className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-ink/80 via-ink/10 to-transparent p-4 text-left text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                <span className="text-xs tracking-widest text-brass-light uppercase">{item.group}</span>
                <span className="mt-0.5 flex items-center justify-between gap-2 text-sm font-medium">
                  <span className="line-clamp-2">{item.title}</span>
                  <Expand className="size-4 shrink-0" aria-hidden />
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          className="fixed inset-0 z-50 flex flex-col bg-ink/95 text-white backdrop-blur-sm"
          onClick={close}
        >
          <div className="flex items-center justify-between gap-4 p-4 sm:px-6" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm text-white/70" aria-live="polite">
              {open! + 1} / {count}
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="Close"
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-16">
            <Image
              key={current.id}
              src={current.src}
              alt={current.alt}
              width={current.width}
              height={current.height}
              sizes="100vw"
              onClick={(e) => e.stopPropagation()}
              className="max-h-full w-auto max-w-full rounded-lg object-contain shadow-2xl"
            />
            {count > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(-1);
                  }}
                  className="absolute left-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:left-4"
                >
                  <ChevronLeft className="size-6" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(1);
                  }}
                  className="absolute right-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:right-4"
                >
                  <ChevronRight className="size-6" aria-hidden />
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 p-4 text-center" onClick={(e) => e.stopPropagation()}>
            <p className="font-medium">{current.title}</p>
            {current.href && (
              <Link href={current.href} className="inline-flex items-center gap-1 text-sm text-brass-light hover:underline">
                View this piece <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
