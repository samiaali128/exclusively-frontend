import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChevronRight, ClipboardList, FileCheck, Leaf, PackageCheck, Truck } from "lucide-react";
import { absoluteUrl } from "@/config/site";
import { getProductBySlug, getPublishedProducts } from "@/lib/catalog/queries";
import { formatDate, toParagraphs } from "@/lib/format";
import { cloudinaryUrl } from "@/lib/cloudinary/shared";
import { getSiteSettings } from "@/lib/settings/queries";
import { Price } from "@/components/products/price";
import type { SiteSettings } from "@/types/settings";
import { productInfo } from "@/config/content";
import { FaqList } from "@/components/site/sections";
import { ProductGallery } from "@/components/products/product-gallery";
import { ProductGrid } from "@/components/products/product-card";
import { WhatsAppButton } from "@/components/whatsapp/whatsapp-button";
import { buttonClasses } from "@/components/ui/button";
import type { Product } from "@/types/catalog";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProductBySlug(slug), getSiteSettings()]);
  if (!product) return { title: "Piece not found", robots: { index: false } };

  const description =
    product.shortDescription ||
    product.description.slice(0, 160) ||
    `${product.name} — available from ${settings.siteName}.`;
  const url = `/products/${product.slug}`;

  return {
    title: product.name,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: product.name,
      description,
      url,
      images: product.images.slice(0, 4).map((img) => ({ url: cloudinaryUrl(img.publicId, "c_limit,w_1200,f_jpg,q_auto"), alt: img.alt })),
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description,
      images: product.primaryImage ? [cloudinaryUrl(product.primaryImage.publicId, "c_limit,w_1200,f_jpg,q_auto")] : undefined,
    },
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProductBySlug(slug), getSiteSettings()]);
  if (!product) notFound();

  const paragraphs = toParagraphs(product.description);
  const related = product.category
    ? (await getPublishedProducts({ categoryId: product.category.id, limit: 5 }))
        .filter((p) => p.id !== product.id)
        .slice(0, 4)
    : [];

  const specs: [string, string][] = [
    ["Reference", product.slug],
    ["Category", product.category?.name ?? "Uncategorised"],
    ["Availability", "Available. Enquire to confirm"],
    ["Photographs", `${product.images.length} ${product.images.length === 1 ? "image" : "images"}`],
    ["Listed", formatDate(product.createdAt, settings.locale)],
  ];

  return (
    <>
      <ProductJsonLd product={product} settings={settings} />
      <div className="border-b border-ink/10 bg-parchment">
        <nav aria-label="Breadcrumb" className="container-page py-4 text-sm text-stone">
          <ol className="flex flex-wrap items-center gap-1">
            <li><Link href="/" className="hover:text-ink">Home</Link></li>
            <li aria-hidden><ChevronRight className="size-3.5" /></li>
            <li><Link href="/products" className="hover:text-ink">Collection</Link></li>
            {product.category && (
              <>
                <li aria-hidden><ChevronRight className="size-3.5" /></li>
                <li>
                  <Link href={`/categories/${product.category.slug}`} className="hover:text-ink">
                    {product.category.name}
                  </Link>
                </li>
              </>
            )}
            <li aria-hidden><ChevronRight className="size-3.5" /></li>
            <li aria-current="page" className="text-ink">{product.name}</li>
          </ol>
        </nav>
      </div>

      <div className="container-page py-10 sm:py-14">
        <article className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <ProductGallery images={product.images} productName={product.name} />

          <div className="lg:sticky lg:top-28 lg:self-start">
            <div className="flex flex-wrap items-center gap-2">
              {product.category && (
                <Link href={`/categories/${product.category.slug}`} className="eyebrow hover:underline">
                  {product.category.name}
                </Link>
              )}
              {product.isFeatured && (
                <span className="rounded bg-moss px-2 py-0.5 text-[0.6875rem] font-semibold tracking-wide text-white uppercase">
                  Featured
                </span>
              )}
            </div>
            <h1 className="mt-2 text-3xl sm:text-4xl">{product.name}</h1>
            <p className="mt-4 text-3xl font-semibold text-moss"><Price value={product.price} /></p>
            {product.shortDescription && (
              <p className="mt-5 text-base leading-relaxed text-stone">{product.shortDescription}</p>
            )}

            <div className="mt-7 rounded-2xl border border-moss/15 bg-gradient-to-br from-moss/[0.07] to-white p-5 shadow-sm">
              <WhatsAppButton product={product} className="w-full" />
              <Link
                href={`/order?product=${product.slug}`}
                className={buttonClasses({ variant: "outline", size: "lg", className: "mt-3 w-full bg-white" })}
              >
                <ClipboardList className="size-5" aria-hidden /> Order this piece
              </Link>
              <p className="mt-3 text-center text-xs text-stone">
                Ask us anything on WhatsApp, or place your order online. We confirm every order with you before payment.
              </p>
            </div>

            <ul className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
              {[
                { icon: Leaf, text: "Ethically sourced" },
                { icon: FileCheck, text: "Paperwork where required" },
                { icon: PackageCheck, text: "Secure packing" },
                { icon: Truck, text: "Worldwide delivery quotes" },
              ].map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2 text-charcoal">
                  <Icon className="size-4 text-moss" aria-hidden /> {text}
                </li>
              ))}
            </ul>

            <dl className="mt-7 divide-y divide-ink/10 overflow-hidden rounded-xl border border-ink/10 bg-white text-sm shadow-sm">
              {specs.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 px-4 py-2.5">
                  <dt className="text-stone">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </article>

        <div className="mt-14 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <section aria-labelledby="details-heading">
            <h2 id="details-heading" className="text-2xl">Product details</h2>
            {paragraphs.length > 0 ? (
              <div className="prose-body mt-4 leading-relaxed text-charcoal">
                {paragraphs.map((p, i) => (
                  <p key={i} className="whitespace-pre-line">{p}</p>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-stone">
                Full details for this piece are available on request. Message us on WhatsApp for photographs,
                measurements and condition notes.
              </p>
            )}
          </section>
          <section aria-labelledby="info-heading">
            <h2 id="info-heading" className="text-2xl">Buying information</h2>
            <div className="mt-4">
              <FaqList items={productInfo} />
            </div>
          </section>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="soft-surface border-t border-ink/10 py-16">
          <div className="container-page">
            <h2 id="related-heading" className="mb-8 text-2xl sm:text-3xl">You may also like</h2>
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </>
  );
}

function ProductJsonLd({ product, settings }: { product: Product; settings: SiteSettings }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription || product.description.slice(0, 500),
    image: product.images.map((img) => cloudinaryUrl(img.publicId, "f_auto,q_auto,w_1200")),
    url: absoluteUrl(`/products/${product.slug}`),
    category: product.category?.name,
    brand: { "@type": "Brand", name: settings.siteName },
    ...(product.price !== null && {
      offers: {
        "@type": "Offer",
        price: product.price.toFixed(2),
        priceCurrency: settings.currency,
        availability: "https://schema.org/InStock",
        url: absoluteUrl(`/products/${product.slug}`),
      },
    }),
  };
  return (
    <script
      type="application/ld+json"
      // Escape "<" so user content can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

function ProductSkeleton() {
  return (
    <div className="container-page animate-pulse py-12" aria-busy="true" aria-label="Loading product">
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="aspect-[4/5] rounded-sm bg-parchment" />
        <div>
          <div className="h-3 w-24 rounded bg-parchment" />
          <div className="mt-4 h-10 w-3/4 rounded bg-parchment" />
          <div className="mt-6 h-6 w-32 rounded bg-parchment" />
          <div className="mt-8 h-12 w-56 rounded bg-parchment" />
        </div>
      </div>
    </div>
  );
}
