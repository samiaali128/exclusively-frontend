import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { CATALOG_TAG } from "./tags";
import { mapGalleryImage, mapProduct, PRODUCT_SELECT, type ProductQueryRow } from "./mappers";
import type { Category, GalleryImage, Product } from "@/types/catalog";

/**
 * Public catalogue reads. Each function is cached with `'use cache'` and tagged
 * with CATALOG_TAG; dashboard mutations call `updateTag(CATALOG_TAG)` so edits
 * appear immediately, while a time-based lifetime keeps multi-instance hosts fresh.
 */

function catalogCache() {
  cacheTag(CATALOG_TAG);
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  catalogCache();
  if (!isSupabaseConfigured) return [];

  const { data, error } = await createPublicClient()
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw new Error(`Failed to load categories: ${error.message}`);
  return data;
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  "use cache";
  catalogCache();
  if (!isSupabaseConfigured) return null;

  const { data, error } = await createPublicClient()
    .from("categories")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(`Failed to load category: ${error.message}`);
  return data;
}

export async function getPublishedProducts(
  options: { categoryId?: string; featuredOnly?: boolean; limit?: number } = {},
): Promise<Product[]> {
  "use cache";
  catalogCache();
  if (!isSupabaseConfigured) return [];

  let query = createPublicClient()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (options.categoryId) query = query.eq("category_id", options.categoryId);
  if (options.featuredOnly) query = query.eq("is_featured", true);
  query = query.limit(Math.min(options.limit ?? 500, 500));

  const { data, error } = await query.overrideTypes<ProductQueryRow[], { merge: false }>();
  if (error) throw new Error(`Failed to load products: ${error.message}`);
  return data.map(mapProduct);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  catalogCache();
  if (!isSupabaseConfigured) return null;

  const { data, error } = await createPublicClient()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle()
    .overrideTypes<ProductQueryRow, { merge: false }>();

  if (error) throw new Error(`Failed to load product: ${error.message}`);
  return data ? mapProduct(data) : null;
}

/** Published categories that have at least one published product, with counts. */
export async function getCategoriesWithCounts(): Promise<(Category & { productCount: number })[]> {
  const [categories, products] = await Promise.all([getCategories(), getPublishedProducts()]);
  const counts = new Map<string, number>();
  for (const p of products) {
    if (p.category) counts.set(p.category.id, (counts.get(p.category.id) ?? 0) + 1);
  }
  return categories
    .map((c) => ({ ...c, productCount: counts.get(c.id) ?? 0 }))
    .filter((c) => c.productCount > 0);
}

/**
 * Photos the manager uploaded for the public gallery, in display order.
 * Returns [] if the table has not been created yet, so the gallery falls back to catalogue photos.
 */
export async function getGalleryImages(): Promise<GalleryImage[]> {
  "use cache";
  catalogCache();
  if (!isSupabaseConfigured) return [];

  const { data, error } = await createPublicClient()
    .from("gallery_images")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(200);

  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") return [];
    throw new Error(`Failed to load gallery images: ${error.message}`);
  }
  return data.map(mapGalleryImage);
}
