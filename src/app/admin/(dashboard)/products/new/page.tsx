import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireManager } from "@/lib/admin/auth";
import { adminListCategories } from "@/lib/admin/queries";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireManager();
  const categories = await adminListCategories();

  return (
    <>
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm text-stone hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Products
      </Link>
      <AdminPageHeader title="Add product" description="Create the product, then upload its images." />
      <ProductForm categories={categories} />
    </>
  );
}
