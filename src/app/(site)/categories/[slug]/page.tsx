import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCategoryBySlug } from "@/lib/catalog/queries";
import { cloudinaryUrl } from "@/lib/cloudinary/shared";
import { getSiteSettings } from "@/lib/settings/queries";
import { PageHeader } from "@/components/site/page-header";
import { CatalogueView } from "@/components/products/catalogue-view";
import { CtaBanner } from "@/components/site/sections";
import { ProductGridSkeleton } from "@/components/products/product-card";

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [category, settings] = await Promise.all([getCategoryBySlug(slug), getSiteSettings()]);
  if (!category) return { title: "Category not found", robots: { index: false } };

  const description =
    category.description || `Browse ${category.name.toLowerCase()} from the ${settings.siteName} collection.`;
  return {
    title: category.name,
    description,
    alternates: { canonical: `/categories/${category.slug}` },
    openGraph: {
      title: category.name,
      description,
      url: `/categories/${category.slug}`,
      images: category.cover_public_id
        ? [{ url: cloudinaryUrl(category.cover_public_id, "c_fill,w_1200,h_630,f_jpg,q_auto"), alt: category.name }]
        : undefined,
    },
  };
}

export default function CategoryPage({ params }: PageProps<"/categories/[slug]">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader eyebrow="Category" title="Loading…" />
          <div className="container-page py-14">
            <ProductGridSkeleton />
          </div>
        </>
      }
    >
      <CategoryContent params={params} />
    </Suspense>
  );
}

async function CategoryContent({ params }: Pick<PageProps<"/categories/[slug]">, "params">) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  return (
    <>
      <PageHeader
        eyebrow="Category"
        title={category.name}
        breadcrumbs={[{ label: "Collection", href: "/products" }, { label: category.name }]}
        image={category.cover_public_id ? { url: cloudinaryUrl(category.cover_public_id), alt: category.name } : undefined}
      >
        {category.description && <p>{category.description}</p>}
      </PageHeader>
      <CatalogueView category={category} />
      <CtaBanner />
    </>
  );
}
