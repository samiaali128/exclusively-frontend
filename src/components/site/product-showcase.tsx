"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export type ShowcaseItem = { src: string; alt: string; title: string; href?: string };

const CHAPTERS = [
  {
    eyebrow: "Sourced with integrity",
    title: "Every piece starts with a true story",
    body: "Specimens come from natural causes, licensed culls and documented historic collections, never taken for taxidermy.",
  },
  {
    eyebrow: "Shaped by hand",
    title: "Anatomically accurate, finished by artisans",
    body: "Archival-grade materials and patient hand work bring every mount to life, from the lines of the body to the look in the eye.",
  },
  {
    eyebrow: "Mounted to last",
    title: "Hand-finished mounts and honest condition notes",
    body: "Every piece is mounted and finished by hand, with clear photographs and an honest condition report before you decide.",
  },
  {
    eyebrow: "Packed with care",
    title: "Wrapped, cushioned and crated for the journey",
    body: "Each piece is protected individually and crated securely, then sealed and labelled before it leaves us.",
  },
  {
    eyebrow: "Out for delivery",
    title: "On its way to your door",
    body: "We handle your order personally, from the first message to the moment it arrives. Ready when you are.",
  },
];

/** Free CC0 stand-in (Poly Haven "Lion Head"). Swap this for your own scanned piece (.glb / .gltf). */
const MODEL_URL = "/models/lion-head/lion_head_1k.gltf";

const PIN_LABELS = ["Hand-set eyes", "Natural-look finish", "Hand-finished base"];
/** Which side of its dot each callout label sits on, so labels point away from the piece. */
const PIN_SIDES: ("left" | "right")[] = ["right", "left", "right"];

const subscribeReduced = (notify: () => void) => {
  const q = matchMedia("(prefers-reduced-motion: reduce)");
  q.addEventListener("change", notify);
  return () => q.removeEventListener("change", notify);
};
const reducedNow = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Scroll-driven 3D showcase. A pinned stage shows a 3D plaque that turns and travels across the screen
 * while the chapters change. Falls back to a static layout for reduced motion or when WebGL is unavailable.
 */
export function ProductShowcase({ items, cta }: { items: ShowcaseItem[]; cta?: ReactNode }) {
  const reduced = useSyncExternalStore(subscribeReduced, reducedNow, () => false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const hintRef = useRef<HTMLDivElement>(null);
  const pinRefs = useRef<(HTMLDivElement | null)[]>([]);

  // exactly one item per chapter (cycle if the catalogue has fewer photos)
  const pieces = CHAPTERS.map((_, i) => items[i % items.length]);
  const static3d = reduced || failed;

  useEffect(() => {
    if (static3d || !hostRef.current || !sectionRef.current) return;
    const section = sectionRef.current;
    const host = hostRef.current;
    let dispose: (() => void) | null = null;
    let cancelled = false;
    let observer: IntersectionObserver | null = null;

    (async () => {
      try {
        const { createShowcaseScene } = await import("./showcase-scene");
        if (cancelled) return;
        const scene = await createShowcaseScene({
          host,
          modelUrl: MODEL_URL,
          getProgress: () => {
            const total = section.offsetHeight - window.innerHeight;
            return total > 0 ? Math.min(1, Math.max(0, -section.getBoundingClientRect().top / total)) : 0;
          },
          onFrame: (progress, u, pins) => {
            pins.forEach((pin, i) => {
              const el = pinRefs.current[i];
              if (!el) return;
              el.style.opacity = String(pin.o);
              el.style.transform = `translate(${pin.x.toFixed(1)}px, ${pin.y.toFixed(1)}px)`;
            });
            chapterRefs.current.forEach((el, i) => {
              if (!el) return;
              const d = Math.abs(u - i);
              const o = d < 0.18 ? 1 : Math.max(0, 1 - (d - 0.18) / 0.22);
              el.style.opacity = String(o);
              el.style.filter = o > 0.98 ? "none" : `blur(${((1 - o) * 7).toFixed(1)}px)`;
              el.style.transform = `translateY(${(u - i) * -36}px)`;
              el.style.pointerEvents = o > 0.6 ? "auto" : "none";
              el.setAttribute("aria-hidden", o < 0.2 ? "true" : "false");
            });
            dotRefs.current.forEach((el, i) => {
              if (!el) return;
              const on = Math.round(u) === i;
              if (el.dataset.on !== String(on)) el.dataset.on = String(on);
            });
            if (hintRef.current) hintRef.current.style.opacity = String(Math.max(0, 1 - progress * 14));
          },
        });
        if (cancelled) {
          scene.dispose();
          return;
        }
        dispose = scene.dispose;
        observer = new IntersectionObserver(([entry]) => scene.setActive(entry.isIntersecting), { rootMargin: "100px" });
        observer.observe(section);
        setReady(true);
      } catch {
        if (!cancelled) setFailed(true); // no WebGL (or load error): use the static layout
      }
    })();

    return () => {
      cancelled = true;
      observer?.disconnect();
      dispose?.();
      setReady(false);
    };
  }, [static3d, items]);

  /* ───────── Static fallback ───────── */
  if (static3d) {
    return (
      <section aria-labelledby="showcase-heading" className="hero-surface relative overflow-hidden py-20 text-white">
        <div className="topo-light absolute inset-0" aria-hidden />
        <div className="container-page relative">
          <p className="eyebrow">How a piece is made</p>
          <h2 id="showcase-heading" className="mt-3 max-w-2xl text-3xl sm:text-5xl">From the wild to your wall</h2>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2">
            {CHAPTERS.map((c, i) => (
              <li key={c.eyebrow} className="flex gap-5 rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                <div className="arch relative aspect-[4/5] w-28 shrink-0 overflow-hidden ring-1 ring-brass-light/40 sm:w-36">
                  <Image src={pieces[i].src} alt={pieces[i].alt} fill sizes="144px" className="object-cover" />
                </div>
                <div>
                  <p className="eyebrow">0{i + 1} · {c.eyebrow}</p>
                  <h3 className="mt-2 text-xl text-white">{c.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/70">{c.body}</p>
                </div>
              </li>
            ))}
          </ol>
          {cta && <div className="mt-10 flex flex-wrap gap-3">{cta}</div>}
        </div>
      </section>
    );
  }

  /* ───────── Pinned 3D stage ───────── */
  return (
    <section
      ref={sectionRef}
      aria-labelledby="showcase-heading"
      className="hero-surface relative h-[540vh] text-white md:h-[600vh]"
    >
      <h2 id="showcase-heading" className="sr-only">From the wild to your wall: how a piece is made</h2>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="topo-light absolute inset-0" aria-hidden />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_32rem_at_50%_46%,rgba(230,189,120,0.13),transparent_70%)]"
          aria-hidden
        />

        {/* poster shown until WebGL is ready */}
        <div
          className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-700 md:justify-end md:pr-[14%] ${ready ? "opacity-0" : "opacity-100"}`}
          aria-hidden
        >
          <Image src="/images/brand/stag-mark.png" alt="" width={120} height={120} className="size-24 animate-pulse opacity-70 md:mr-24" />
        </div>

        <div ref={hostRef} className="absolute inset-0" aria-hidden />

        {/* callouts pinned to the 3D piece */}
        <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden>
          {PIN_LABELS.map((label, i) => (
            <div
              key={label}
              ref={(el) => {
                pinRefs.current[i] = el;
              }}
              style={{ opacity: 0 }}
              className="absolute top-0 left-0 will-change-transform"
            >
              <span className="absolute -top-1.5 -left-1.5 size-3 rounded-full bg-brass-light shadow-[0_0_0_4px_rgba(230,189,120,0.25)]" />
              <span className="absolute -top-1.5 -left-1.5 size-3 animate-ping rounded-full bg-brass-light/60" />
              {PIN_SIDES[i] === "right" ? (
                <>
                  <span className="absolute top-[-0.2rem] left-5 h-px w-8 bg-brass-light/70" />
                  <span className="absolute top-[-0.85rem] left-14 rounded-full border border-brass-light/40 bg-ink/70 px-3 py-1 text-xs font-medium whitespace-nowrap text-white backdrop-blur">
                    {label}
                  </span>
                </>
              ) : (
                <>
                  <span className="absolute top-[-0.2rem] right-5 h-px w-8 bg-brass-light/70" />
                  <span className="absolute top-[-0.85rem] right-14 rounded-full border border-brass-light/40 bg-ink/70 px-3 py-1 text-xs font-medium whitespace-nowrap text-white backdrop-blur">
                    {label}
                  </span>
                </>
              )}
            </div>
          ))}
        </div>

        {/* chapters */}
        <div className="container-page pointer-events-none relative h-full">
          {CHAPTERS.map((c, i) => {
            const left = i % 2 === 0; // plaque on the right for even chapters, so text sits on the left
            return (
              <div
                key={c.eyebrow}
                className={`absolute bottom-[7svh] w-full md:top-1/2 md:bottom-auto md:w-[min(26rem,44%)] md:-translate-y-1/2 ${left ? "md:left-8" : "md:right-10"}`}
              >
                <div
                  ref={(el) => {
                    chapterRefs.current[i] = el;
                  }}
                  style={{ opacity: i === 0 ? 1 : 0 }}
                  className="relative rounded-2xl bg-ink/55 p-5 backdrop-blur-md will-change-transform md:bg-transparent md:p-0 md:backdrop-blur-none"
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -top-[8.5rem] -left-3 hidden text-[9rem] leading-none font-bold tracking-tighter text-[color:rgba(230,189,120,0.09)] select-none md:block"
                  >
                    0{i + 1}
                  </span>
                  <p className="eyebrow relative">0{i + 1} / 0{CHAPTERS.length} · {c.eyebrow}</p>
                  <span className="relative mt-3 block h-0.5 w-12 rounded-full bg-gradient-to-r from-brass-light to-moss" aria-hidden />
                  <h3 className="relative mt-4 text-2xl leading-tight text-white sm:text-3xl md:text-4xl">{c.title}</h3>
                  <p className="relative mt-3 text-sm leading-relaxed text-white/75 sm:text-base">{c.body}</p>
                  {i === CHAPTERS.length - 1 && cta && <div className="mt-6 flex flex-wrap gap-3">{cta}</div>}
                </div>
              </div>
            );
          })}
        </div>

        {/* progress rail */}
        <div className="absolute top-1/2 right-4 hidden -translate-y-1/2 flex-col gap-3 md:flex" aria-hidden>
          {CHAPTERS.map((_, i) => (
            <span
              key={i}
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
              data-on={i === 0}
              className="h-6 w-1 rounded-full bg-white/20 transition-all duration-300 data-[on=true]:h-10 data-[on=true]:bg-brass-light"
            />
          ))}
        </div>

        <div ref={hintRef} className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-xs tracking-widest text-white/60 uppercase md:flex" aria-hidden>
          Scroll to explore
          <ChevronDown className="size-4 animate-bounce" />
        </div>
      </div>
    </section>
  );
}
