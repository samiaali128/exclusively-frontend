"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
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

/* ------------------------------------------------------------------ *
 * Layout: masonry columns that all end on the same line.
 *
 * Photos are split across columns so the column heights are as equal as possible. Whatever small
 * difference is left is absorbed by the tiles themselves (CSS flex-grow + object-cover crop a few
 * percent), so every column finishes flush at the bottom. If a column count would need heavy
 * cropping (very few photos, e.g. after filtering), fewer columns are used instead.
 * ------------------------------------------------------------------ */

const MAX_CROP = 0.15; // largest tolerated height change for a column
const ratioOf = (it: GalleryItem) => Math.min(1.9, Math.max(0.55, it.height / it.width));

function partition(r: number[], c: number): number[][] {
  const cols: number[][] = Array.from({ length: c }, () => []);
  const h = new Array<number>(c).fill(0);
  r.forEach((v, i) => {
    let k = 0;
    for (let j = 1; j < c; j++) if (h[j] < h[k]) k = j;
    cols[k].push(i);
    h[k] += v;
  });
  if (c === 1) return cols;

  const cost = (hs: number[]) => {
    const m = hs.reduce((a, b) => a + b, 0) / c;
    return hs.reduce((a, b) => a + (b - m) ** 2, 0);
  };
  // Local search: move or swap single photos while it makes the columns more even.
  for (let iter = 0; iter < 200; iter++) {
    let best = cost(h), move: [number, number, number, number] | null = null; // from, idx, to, swapIdx(-1 = move)
    for (let a = 0; a < c; a++) {
      for (let ia = 0; ia < cols[a].length; ia++) {
        const va = r[cols[a][ia]];
        for (let b = 0; b < c; b++) {
          if (b === a) continue;
          if (cols[a].length > 1) {
            const hs = [...h]; hs[a] -= va; hs[b] += va;
            const cs = cost(hs);
            if (cs < best - 1e-9) { best = cs; move = [a, ia, b, -1]; }
          }
          for (let ib = 0; ib < cols[b].length; ib++) {
            const vb = r[cols[b][ib]];
            const hs = [...h]; hs[a] += vb - va; hs[b] += va - vb;
            const cs = cost(hs);
            if (cs < best - 1e-9) { best = cs; move = [a, ia, b, ib]; }
          }
        }
      }
    }
    if (!move) break;
    const [a, ia, b, ib] = move;
    const pa = cols[a][ia];
    if (ib === -1) {
      cols[a].splice(ia, 1); cols[b].push(pa);
      h[a] -= r[pa]; h[b] += r[pa];
    } else {
      const pb = cols[b][ib];
      cols[a][ia] = pb; cols[b][ib] = pa;
      h[a] += r[pb] - r[pa]; h[b] += r[pa] - r[pb];
    }
  }
  cols.forEach((col) => col.sort((x, y) => x - y)); // keep reading order inside a column
  return cols;
}

function layoutColumns(items: GalleryItem[], wanted: number): { cols: number[][]; ratios: number[] } {
  const ratios = items.map(ratioOf);
  for (let c = Math.min(wanted, items.length); c >= 1; c--) {
    const cols = partition(ratios, c);
    const heights = cols.map((col) => col.reduce((sum, i) => sum + ratios[i], 0));
    const mean = heights.reduce((a, b) => a + b, 0) / c;
    const dev = Math.max(...heights.map((h) => Math.abs(mean / h - 1)));
    if (c === 1 || dev <= MAX_CROP) return { cols, ratios };
  }
  return { cols: [items.map((_, i) => i)], ratios };
}

/** Number of columns for the current viewport (2 on phones, 3 on tablets, 4 on desktop). */
function useColumnCount() {
  const subscribe = useCallback((notify: () => void) => {
    const queries = [matchMedia("(min-width: 560px)"), matchMedia("(min-width: 900px)")];
    queries.forEach((q) => q.addEventListener("change", notify));
    return () => queries.forEach((q) => q.removeEventListener("change", notify));
  }, []);
  const get = () => (matchMedia("(min-width: 900px)").matches ? 4 : matchMedia("(min-width: 560px)").matches ? 3 : 2);
  return useSyncExternalStore(subscribe, get, () => 3);
}

export function MasonryGallery({ items, groups }: { items: GalleryItem[]; groups: string[] }) {
  const [active, setActive] = useState("All");
  const [open, setOpen] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const swipeX = useRef<number | null>(null);

  const visible = useMemo(() => (active === "All" ? items : items.filter((i) => i.group === active)), [items, active]);
  const count = visible.length;
  const wanted = useColumnCount();
  const { cols, ratios } = useMemo(() => layoutColumns(visible, wanted), [visible, wanted]);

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

      <div
        className="mx-auto mt-8 flex items-stretch gap-3 sm:mt-10 sm:gap-4"
        // With only a few photos (fewer columns) keep tiles a sensible size instead of stretching across the page.
        style={{ maxWidth: `${cols.length * 380 + (cols.length - 1) * 16}px` }}
      >
        {cols.map((col, ci) => (
          <ul key={ci} className="flex min-w-0 flex-1 flex-col gap-3 sm:gap-4">
            {col.map((i) => {
              const item = visible[i];
              return (
                <li
                  key={item.id}
                  className="relative shrink-0"
                  style={{ aspectRatio: `1 / ${ratios[i]}`, flexGrow: ratios[i] }}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      lastFocus.current = e.currentTarget;
                      setOpen(i);
                    }}
                    aria-label={`Open photo: ${item.title || item.alt}`}
                    className="group absolute inset-0 block cursor-zoom-in overflow-hidden rounded-xl bg-parchment shadow-sm ring-1 ring-ink/5 transition-shadow duration-300 hover:shadow-xl hover:shadow-ink/15 sm:rounded-2xl"
                  >
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      loading={i < 6 ? "eager" : "lazy"}
                      sizes="(min-width: 1536px) 360px, (min-width: 900px) 25vw, (min-width: 560px) 34vw, 50vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <span className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-ink/80 via-ink/10 to-transparent p-3 text-left text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 sm:p-4">
                      <span className="text-[10px] tracking-widest text-brass-light uppercase sm:text-xs">{item.group}</span>
                      {item.title && (
                        <span className="mt-0.5 flex items-center justify-between gap-2 text-xs font-medium sm:text-sm">
                          <span className="line-clamp-2">{item.title}</span>
                          <Expand className="size-4 shrink-0" aria-hidden />
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
      </div>

      {current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.title || current.alt}
          className="fixed inset-0 z-50 flex flex-col bg-ink/95 pb-[env(safe-area-inset-bottom)] text-white backdrop-blur-sm"
          onClick={close}
          onTouchStart={(e) => {
            swipeX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (swipeX.current === null) return;
            const dx = e.changedTouches[0].clientX - swipeX.current;
            swipeX.current = null;
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
          }}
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
              className="max-h-full w-auto max-w-full rounded-lg object-contain shadow-2xl select-none"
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
            {current.title && <p className="font-medium">{current.title}</p>}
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
