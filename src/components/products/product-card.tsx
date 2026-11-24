import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Feather } from "lucide-react";
import { Price } from "./price";
import type { Product } from "@/types/catalog";

export async function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  return (
    <article className="card-lift group flex h-full flex-col overflow-hidden rounded-xl border border-ink/10 bg-white shadow-sm">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-parchment">
        {product.primaryImage ? (
          <Image
            src={product.primaryImage.url}
            alt={product.primaryImage.alt}
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            priority={priority}
            loading={priority ? undefined : "lazy"}
          />
        ) : (
          <span className="flex h-full items-center justify-center text-stone">
            <Feather className="size-10" aria-hidden />
            <span className="sr-only">No image available</span>
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-center bg-gradient-to-t from-black/70 to-transparent px-3 pt-8 pb-3 text-sm font-medium text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100" aria-hidden>
          View details
        </span>
        {product.isFeatured && (
          <span className="absolute top-3 left-3 rounded-full bg-gradient-to-r from-brass to-[#c48a2c] px-2.5 py-1 text-[0.6875rem] font-semibold tracking-wide text-white uppercase shadow">
            Featured
          </span>
        )}
        {product.images.length > 1 && (
          <span className="absolute top-3 right-3 rounded-full bg-ink/70 px-2 py-1 text-[0.6875rem] text-white backdrop-blur">
            {product.images.length} photos
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        {product.category && <p className="eyebrow text-[0.6875rem]">{product.category.name}</p>}
        <h3 className="mt-1 text-base leading-snug sm:text-lg">
          <Link href={`/products/${product.slug}`} className="hover:text-moss">
            {product.name}
          </Link>
        </h3>
        {product.shortDescription && (
          <p className="mt-1.5 line-clamp-2 text-sm text-stone">{product.shortDescription}</p>
        )}
        <div className="mt-auto flex items-center justify-between pt-4">
          <p className="text-sm font-semibold text-ink"><Price value={product.price} /></p>
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-moss hover:underline"
            aria-label={`View details for ${product.name}`}
          >
            Details <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, prioritizeFirst = 0 }: { products: Product[]; prioritizeFirst?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product, i) => (
        <li key={product.id}>
          <ProductCard product={product} priority={i < prioritizeFirst} />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 xl:grid-cols-4" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="animate-pulse overflow-hidden rounded-lg border border-ink/10 bg-white">
          <div className="aspect-[4/5] bg-parchment" />
          <div className="space-y-2 p-4">
            <div className="h-3 w-1/3 rounded bg-parchment" />
            <div className="h-5 w-2/3 rounded bg-parchment" />
          </div>
        </li>
      ))}
    </ul>
  );
}
