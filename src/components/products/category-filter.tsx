import Link from "next/link";
import type { Category } from "@/types/catalog";

/** Link-based category filter (crawlable, SEO-friendly URLs: /categories/<slug>). */
export function CategoryFilter({
  categories,
  activeSlug,
}: {
  categories: (Category & { productCount: number })[];
  activeSlug?: string;
}) {
  if (categories.length === 0) return null;

  const pill =
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-4 py-2 text-sm font-medium transition-colors";
  const inactive = "border-ink/15 bg-white text-charcoal hover:border-moss hover:text-moss";
  const active = "border-moss bg-moss text-white";

  return (
    <nav aria-label="Filter by category" className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <ul className="flex gap-2 sm:flex-wrap">
        <li>
          <Link
            href="/products"
            aria-current={!activeSlug ? "page" : undefined}
            className={`${pill} ${!activeSlug ? active : inactive}`}
          >
            All
          </Link>
        </li>
        {categories.map((category) => {
          const isActive = category.slug === activeSlug;
          return (
            <li key={category.id}>
              <Link
                href={`/categories/${category.slug}`}
                aria-current={isActive ? "page" : undefined}
                className={`${pill} ${isActive ? active : inactive}`}
              >
                {category.name}
                <span className={isActive ? "text-white/70" : "text-stone"}>{category.productCount}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
