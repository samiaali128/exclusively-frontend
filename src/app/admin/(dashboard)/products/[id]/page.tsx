import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireManager } from "@/lib/admin/auth";
import { adminGetProduct, adminListCategories } from "@/lib/admin/queries";
import { AdminPageHeader, Panel, StatusBadge } from "@/components/admin/admin-page-header";
import { ProductForm } from "@/components/admin/product-form";
import { ImageManager } from "@/components/admin/image-manager";
import { ProductRowActions } from "@/components/admin/product-row-actions";
import { FormMessage } from "@/components/admin/form-message";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireManager();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [product, categories] = await Promise.all([adminGetProduct(id), adminListCategories()]);
  if (!product) notFound();

  // Dashboard shows images in their stored order (the public gallery leads with the primary).
  const images = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm text-stone hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Products
      </Link>
      <AdminPageHeader
        title={product.name}
        description={`/products/${product.slug}`}
        actions={
          <div className="flex items-center gap-3 rounded-lg border border-ink/10 bg-white px-3 py-1.5">
            <StatusBadge published={product.isPublished} />
            <ProductRowActions
              product={{ id: product.id, name: product.name, slug: product.slug, isPublished: product.isPublished, isFeatured: product.isFeatured }}
              redirectAfterDelete
              showEdit={false}
            />
          </div>
        }
      />

      {sp.created === "1" && (
        <div className="mb-6">
          <FormMessage type="success">Product created. Now add some images below.</FormMessage>
        </div>
      )}

      <Panel title={`Images (${images.length})`} className="mb-6">
        <ImageManager productId={product.id} productName={product.name} images={images} />
      </Panel>

      <ProductForm product={product} categories={categories} />
    </>
  );
}
