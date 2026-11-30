import type { Metadata } from "next";
import { getPublishedProducts } from "@/lib/catalog/queries";
import { getSiteSettings } from "@/lib/settings/queries";
import { PageHeader } from "@/components/site/page-header";
import { CtaBanner } from "@/components/site/sections";
import { MasonryGallery, type GalleryItem } from "@/components/gallery/masonry-gallery";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: "Gallery",
    description: `Photo gallery from ${settings.siteName}: finished mounts, trophies and behind-the-scenes shots from our workshop.`,
    alternates: { canonical: "/gallery" },
  };
}

/** Real photographs of the workshop, always shown (they are not products). */
const WORKSHOP: GalleryItem[] = [
  {
    id: "workshop-1",
    src: "/images/site/workshop-plaques.jpg",
    alt: "Walls of hand-finished wooden trophy plaques in different woods and shapes",
    width: 1080,
    height: 810,
    title: "Hand-finished trophy plaques",
    group: "Workshop",
  },
  {
    id: "workshop-2",
    src: "/images/site/workshop-plaques-2.jpg",
    alt: "Rows of walnut, oak and olive wood display plaques in the workshop",
    width: 1080,
    height: 810,
    title: "Plaques in walnut, oak and olive wood",
    group: "Workshop",
  },
  {
    id: "workshop-3",
    src: "/images/site/showroom-peacock.jpg",
    alt: "A mounted peacock displayed in an elegant showroom",
    width: 739,
    height: 924,
    title: "A peacock in the showroom",
    group: "Showroom",
  },
];

export default async function GalleryPage() {
  const products = await getPublishedProducts();

  const productItems: GalleryItem[] = products.flatMap((p) =>
    p.images.map((img) => ({
      id: img.id,
      src: img.url,
      alt: img.alt,
      width: img.width ?? 800,
      height: img.height ?? 1000,
      title: p.name,
      group: p.category?.name ?? "Collection",
      href: `/products/${p.slug}`,
    })),
  );

  // Interleave workshop photos through the product photos so the grid feels mixed.
  const items: GalleryItem[] = [];
  const rest = [...WORKSHOP];
  productItems.forEach((it, i) => {
    items.push(it);
    if ((i + 1) % 5 === 0 && rest.length) items.push(rest.shift()!);
  });
  items.push(...rest);

  const groups = [...new Set(items.map((i) => i.group))];

  return (
    <>
      <PageHeader eyebrow="Gallery" title="Gallery" breadcrumbs={[{ label: "Gallery" }]}>
        <p>A closer look at our finished pieces and the craftsmanship behind them. Tap any photo to enlarge it.</p>
      </PageHeader>

      <section className="container-page py-14">
        <MasonryGallery items={items} groups={groups} />
      </section>

      <CtaBanner />
    </>
  );
}
