import type { Metadata } from "next";
import { Suspense } from "react";
import { getPublishedProducts } from "@/lib/catalog/queries";
import { getSiteSettings } from "@/lib/settings/queries";
import { PageHeader } from "@/components/site/page-header";
import { OrderForm, type OrderableProduct } from "@/components/orders/order-form";

export const metadata: Metadata = {
  title: "Place an order",
  description: "Place an order for a piece you have discussed with us. We confirm every order on WhatsApp before payment.",
  alternates: { canonical: "/order" },
  robots: { index: false },
};

export default function OrderPage({ searchParams }: PageProps<"/order">) {
  return (
    <>
      <PageHeader eyebrow="Order online" title="Place an order" breadcrumbs={[{ label: "Place an order" }]}>
        <p>
          Choose your piece, add your details and pick how you would like to pay. We will confirm everything with you
          on WhatsApp before any payment is made.
        </p>
      </PageHeader>
      <div className="container-page py-12 sm:py-16">
        <Suspense fallback={<FormSkeleton />}>
          <OrderContent searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function OrderContent({ searchParams }: Pick<PageProps<"/order">, "searchParams">) {
  const sp = await searchParams;
  const slug = Array.isArray(sp.product) ? sp.product[0] : sp.product;
  const [products, settings] = await Promise.all([getPublishedProducts(), getSiteSettings()]);

  // Keep the dropdown in category order, newest first within each category.
  const orderable: OrderableProduct[] = products
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      categoryName: p.category?.name ?? "Other pieces",
      price: p.price,
      imageUrl: p.primaryImage?.url ?? null,
    }))
    .sort((a, b) => a.categoryName.localeCompare(b.categoryName));

  const initial = slug ? (orderable.find((p) => p.slug === slug)?.id ?? null) : null;

  if (orderable.length === 0) {
    return <p className="text-stone">There are no pieces available to order right now. Please message us on WhatsApp.</p>;
  }

  return (
    <OrderForm
      // A new piece in the link starts a fresh form instead of keeping the previous one.
      key={initial ?? "none"}
      products={orderable}
      initialProductId={initial}
      currency={settings.currency}
      locale={settings.locale}
      whatsappNumber={settings.whatsappNumber}
      siteName={settings.siteName}
      bankDetails={settings.bankDetails}
    />
  );
}

function FormSkeleton() {
  return (
    <div className="grid animate-pulse gap-8 lg:grid-cols-[1fr_340px]" aria-busy="true" aria-label="Loading order form">
      <div className="space-y-8">
        <div className="h-48 rounded-2xl bg-parchment" />
        <div className="h-80 rounded-2xl bg-parchment" />
      </div>
      <div className="h-64 rounded-2xl bg-parchment" />
    </div>
  );
}
