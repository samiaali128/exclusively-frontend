import { getCategoriesWithCounts, getPublishedProducts } from "@/lib/catalog/queries";
import { CategoryFilter } from "./category-filter";
import { ProductGrid } from "./product-card";
import { EmptyState } from "@/components/site/page-header";
import { WhatsAppButton } from "@/components/whatsapp/whatsapp-button";

/** Product listing with category filter. Shared by /products and /categories/[slug]. */
export async function CatalogueView({ category }: { category?: { id: string; slug: string } }) {
  const [categories, products] = await Promise.all([
    getCategoriesWithCounts(),
    getPublishedProducts({ categoryId: category?.id }),
  ]);

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mb-8 flex flex-col gap-4 border-b border-ink/10 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <CategoryFilter categories={categories} activeSlug={category?.slug} />
        <p className="shrink-0 text-sm text-stone" aria-live="polite">
          Showing <strong className="text-ink">{products.length}</strong> {products.length === 1 ? "piece" : "pieces"}
        </p>
      </div>
      {products.length > 0 ? (
        <ProductGrid products={products} prioritizeFirst={4} />
      ) : (
        <EmptyState title="No pieces here just yet">
          <p>New specimens are added regularly. Tell us what you are looking for.</p>
          <div className="mt-6 flex justify-center">
            <WhatsAppButton size="md" />
          </div>
        </EmptyState>
      )}
    </div>
  );
}
