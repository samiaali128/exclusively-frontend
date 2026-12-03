import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { mapGalleryImage, mapProduct, PRODUCT_SELECT, type ProductQueryRow } from "@/lib/catalog/mappers";
import { mapSettings } from "@/lib/settings/mappers";
import { requireManager } from "./auth";
import type { SiteSettings } from "@/types/settings";
import { defaultSettings } from "@/config/site";
import type { Category, GalleryImage, Product } from "@/types/catalog";

/** Dashboard reads: uncached, run with the manager's session (sees unpublished rows). */

export async function adminListProducts(
  filters: { q?: string; status?: string; category?: string } = {},
): Promise<Product[]> {
  await requireManager();
  const supabase = await createServerSupabase();

  let query = supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .order("updated_at", { ascending: false })
    .limit(1000);

  const q = filters.q?.trim().slice(0, 100);
  if (q) {
    // Escape PostgREST/LIKE special characters.
    const safe = q.replace(/[\\%_,()*."']/g, " ").trim();
    if (safe) query = query.or(`name.ilike.%${safe}%,slug.ilike.%${safe}%`);
  }
  if (filters.status === "published") query = query.eq("is_published", true);
  if (filters.status === "draft") query = query.eq("is_published", false);
  if (filters.status === "featured") query = query.eq("is_featured", true);
  if (filters.category === "none") query = query.is("category_id", null);
  else if (filters.category && /^[0-9a-f-]{36}$/i.test(filters.category)) {
    query = query.eq("category_id", filters.category);
  }

  const { data, error } = await query.overrideTypes<ProductQueryRow[], { merge: false }>();
  if (error) throw new Error(`Failed to load products: ${error.message}`);
  return data.map(mapProduct);
}

export async function adminGetProduct(id: string): Promise<Product | null> {
  await requireManager();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<ProductQueryRow, { merge: false }>();
  if (error) throw new Error(`Failed to load product: ${error.message}`);
  return data ? mapProduct(data) : null;
}

export async function adminListCategories(): Promise<(Category & { productCount: number })[]> {
  await requireManager();
  const supabase = await createServerSupabase();
  const [{ data: categories, error }, { data: products, error: productsError }] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order").order("name"),
    supabase.from("products").select("category_id"),
  ]);
  if (error) throw new Error(`Failed to load categories: ${error.message}`);
  if (productsError) throw new Error(`Failed to load products: ${productsError.message}`);

  const counts = new Map<string, number>();
  for (const p of products) {
    if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);
  }
  return categories.map((c) => ({ ...c, productCount: counts.get(c.id) ?? 0 }));
}

export async function adminStats() {
  await requireManager();
  const supabase = await createServerSupabase();
  const count = async (build: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => {
    const { count: n, error } = await build(base());
    if (error) throw new Error(error.message);
    return n ?? 0;
  };
  function base() {
    return supabase.from("products").select("id", { count: "exact", head: true });
  }
  const [total, published, featured, categories] = await Promise.all([
    count((q) => q),
    count((q) => q.eq("is_published", true)),
    count((q) => q.eq("is_featured", true)),
    supabase
      .from("categories")
      .select("id", { count: "exact", head: true })
      .then(({ count: n }) => n ?? 0),
  ]);
  return { total, published, drafts: total - published, featured, categories };
}

export async function adminGetSettings(): Promise<SiteSettings> {
  await requireManager();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("site_settings").select("*").eq("id", true).maybeSingle();
  if (error) throw new Error(`Failed to load settings: ${error.message}`);
  return data ? mapSettings(data) : defaultSettings;
}

/** Gallery photos for the dashboard. `setupNeeded` is true when the gallery_images table does not exist yet. */
export async function adminListGalleryImages(): Promise<{ images: GalleryImage[]; setupNeeded: boolean }> {
  await requireManager();
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("gallery_images")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") return { images: [], setupNeeded: true };
    throw new Error(`Failed to load gallery images: ${error.message}`);
  }
  return { images: data.map(mapGalleryImage), setupNeeded: false };
}
