import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Feather, Plus, Search } from "lucide-react";
import { requireManager } from "@/lib/admin/auth";
import { adminListCategories, adminListProducts } from "@/lib/admin/queries";
import { formatDate } from "@/lib/format";
import { Price } from "@/components/products/price";
import { buttonClasses } from "@/components/ui/button";
import { AdminPageHeader, StatusBadge } from "@/components/admin/admin-page-header";
import { ProductRowActions } from "@/components/admin/product-row-actions";

export const metadata: Metadata = { title: "Products" };

function param(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireManager();
  const sp = await searchParams;
  const filters = { q: param(sp.q), status: param(sp.status), category: param(sp.category) };
  const [products, categories] = await Promise.all([adminListProducts(filters), adminListCategories()]);
  const isFiltered = Boolean(filters.q || filters.status || filters.category);

  return (
    <>
      <AdminPageHeader
        title="Products"
        description={`${products.length} ${products.length === 1 ? "product" : "products"}${isFiltered ? " matching filters" : ""}`}
        actions={
          <Link href="/admin/products/new" className={buttonClasses()}>
            <Plus className="size-4" aria-hidden /> Add product
          </Link>
        }
      />

      <form method="get" className="mb-6 flex flex-wrap items-end gap-3 rounded-lg border border-ink/10 bg-white p-4 shadow-sm" role="search">
        <div className="min-w-48 flex-1">
          <label htmlFor="q" className="field-label">Search</label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" aria-hidden />
            <input id="q" name="q" defaultValue={filters.q} maxLength={100} placeholder="Name or slug" className="field-input pl-9" />
          </div>
        </div>
        <div>
          <label htmlFor="status" className="field-label">Status</label>
          <select id="status" name="status" defaultValue={filters.status} className="field-input">
            <option value="">All</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
            <option value="featured">Featured</option>
          </select>
        </div>
        <div>
          <label htmlFor="category" className="field-label">Category</label>
          <select id="category" name="category" defaultValue={filters.category} className="field-input">
            <option value="">All</option>
            <option value="none">Uncategorised</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <button type="submit" className={buttonClasses({ variant: "outline" })}>Filter</button>
        {isFiltered && (
          <Link href="/admin/products" className={buttonClasses({ variant: "ghost" })}>Clear</Link>
        )}
      </form>

      {products.length === 0 ? (
        <div className="rounded-lg border border-dashed border-ink/20 bg-white px-6 py-16 text-center text-sm text-stone">
          {isFiltered ? "No products match these filters." : "No products yet. Add your first product to get started."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-ink/10 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-ink/10 bg-ivory text-xs tracking-wide text-stone uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Product</th>
                <th scope="col" className="px-4 py-3 font-medium">Category</th>
                <th scope="col" className="px-4 py-3 font-medium">Price</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Updated</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-ivory/60">
                  <td className="px-4 py-3">
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                      <span className="relative size-12 shrink-0 overflow-hidden rounded bg-parchment">
                        {p.primaryImage ? (
                          <Image src={p.primaryImage.url} alt="" fill sizes="48px" className="object-cover" />
                        ) : (
                          <Feather className="m-3.5 size-5 text-stone" aria-hidden />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-medium hover:underline">{p.name}</span>
                        <span className="block text-xs text-stone">/{p.slug} · {p.images.length} images</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-stone">{p.category?.name ?? "—"}</td>
                  <td className="px-4 py-3"><Price value={p.price} fallback="On request" /></td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <StatusBadge published={p.isPublished} />
                      {p.isFeatured && (
                        <span className="inline-flex rounded-full bg-brass/15 px-2 py-0.5 text-xs font-medium text-[#7a5f33]">Featured</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-stone">{formatDate(p.updatedAt)}</td>
                  <td className="px-4 py-3">
                    <ProductRowActions product={{ id: p.id, name: p.name, slug: p.slug, isPublished: p.isPublished, isFeatured: p.isFeatured }} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
