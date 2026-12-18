import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Feather, Plus } from "lucide-react";
import { requireManager } from "@/lib/admin/auth";
import { adminListProducts, adminStats } from "@/lib/admin/queries";
import { adminCountNewOrders } from "@/lib/admin/orders";
import { formatDate } from "@/lib/format";
import { buttonClasses } from "@/components/ui/button";
import { AdminPageHeader, Panel, StatusBadge } from "@/components/admin/admin-page-header";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  await requireManager();
  const [stats, products, newOrders] = await Promise.all([adminStats(), adminListProducts(), adminCountNewOrders()]);
  const recent = products.slice(0, 6);

  const cards = [
    { label: "New orders", value: newOrders, href: "/admin/orders?status=new" },
    { label: "Total products", value: stats.total, href: "/admin/products" },
    { label: "Published", value: stats.published, href: "/admin/products?status=published" },
    { label: "Drafts", value: stats.drafts, href: "/admin/products?status=draft" },
    { label: "Featured", value: stats.featured, href: "/admin/products?status=featured" },
    { label: "Categories", value: stats.categories, href: "/admin/categories" },
  ];

  return (
    <>
      <AdminPageHeader
        title="Overview"
        description="Manage orders and your catalogue: products, images and categories."
        actions={
          <Link href="/admin/products/new" className={buttonClasses()}>
            <Plus className="size-4" aria-hidden /> Add product
          </Link>
        }
      />

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <li key={card.label}>
            <Link href={card.href} className="block rounded-lg border border-ink/10 bg-white p-5 shadow-sm hover:border-brass">
              <p className="text-sm text-stone">{card.label}</p>
              <p className="mt-1 text-3xl font-semibold">{card.value}</p>
            </Link>
          </li>
        ))}
      </ul>

      <Panel title="Recently updated" className="mt-8">
        {recent.length === 0 ? (
          <p className="text-sm text-stone">
            No products yet.{" "}
            <Link href="/admin/products/new" className="underline">Add your first product</Link>.
          </p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {recent.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/products/${p.id}`} className="flex items-center gap-4 py-3 hover:bg-ivory">
                  <span className="relative size-12 shrink-0 overflow-hidden rounded bg-parchment">
                    {p.primaryImage ? (
                      <Image src={p.primaryImage.url} alt="" fill sizes="48px" className="object-cover" />
                    ) : (
                      <Feather className="m-3.5 size-5 text-stone" aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="block text-xs text-stone">Updated {formatDate(p.updatedAt)}</span>
                  </span>
                  <StatusBadge published={p.isPublished} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
