"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Feather, X } from "lucide-react";
import type { ProductImage } from "@/types/catalog";

export function ProductGallery({ images, productName }: { images: ProductImage[]; productName: string }) {
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const count = images.length;

  const go = useCallback((delta: number) => setIndex((i) => (i + delta + count) % count), [count]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [lightbox, go]);

  if (count === 0) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center rounded-2xl bg-parchment text-stone">
        <Feather className="size-12" aria-hidden />
        <span className="sr-only">No images available for {productName}</span>
      </div>
    );
  }

  const current = images[index];

  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-parchment">
        <button
          type="button"
          onClick={() => setLightbox(true)}
          className="absolute inset-0 cursor-zoom-in"
          aria-label={`Enlarge image ${index + 1} of ${count}`}
        >
          <Image
            key={current.id}
            src={current.url}
            alt={current.alt}
            fill
            priority={index === 0}
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </button>
        {count > 1 && (
          <>
            <GalleryArrow direction="prev" onClick={() => go(-1)} />
            <GalleryArrow direction="next" onClick={() => go(1)} />
            <p className="absolute right-3 bottom-3 rounded-full bg-ink/70 px-2.5 py-1 text-xs text-ivory" aria-live="polite">
              {index + 1} / {count}
            </p>
          </>
        )}
      </div>

      {count > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6" aria-label="Product images">
          {images.map((img, i) => (
            <li key={img.id}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === index}
                className="relative block aspect-square w-full overflow-hidden rounded-2xl bg-parchment opacity-70 ring-brass transition hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:ring-2"
              >
                <Image src={img.url} alt="" fill sizes="120px" loading="lazy" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} image viewer`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/95 p-4"
          onClick={() => setLightbox(false)}
        >
          <button
            type="button"
            onClick={() => setLightbox(false)}
            className="absolute top-4 right-4 inline-flex size-11 items-center justify-center rounded-full bg-ivory/10 text-ivory hover:bg-ivory/20"
            aria-label="Close image viewer"
            autoFocus
          >
            <X className="size-6" />
          </button>
          <div className="relative h-[85vh] w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <Image src={current.url} alt={current.alt} fill sizes="100vw" className="object-contain" />
            {count > 1 && (
              <>
                <GalleryArrow direction="prev" onClick={() => go(-1)} dark />
                <GalleryArrow direction="next" onClick={() => go(1)} dark />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function GalleryArrow({ direction, onClick, dark = false }: { direction: "prev" | "next"; onClick: () => void; dark?: boolean }) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === "prev" ? "Previous image" : "Next image"}
      className={`absolute top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full ${
        dark ? "bg-ivory/15 text-ivory hover:bg-ivory/25" : "bg-ivory/85 text-ink hover:bg-ivory"
      } ${direction === "prev" ? "left-3" : "right-3"}`}
    >
      <Icon className="size-5" />
    </button>
  );
}
