import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  CircleCheck,
  FileCheck,
  Handshake,
  Images,
  Leaf,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { enquirySteps, homeFaqs, services, trustPoints } from "@/config/content";
import { getCategoriesWithCounts, getGalleryImages, getPublishedProducts } from "@/lib/catalog/queries";
import { cloudinaryUrl } from "@/lib/cloudinary/shared";
import { getSiteSettings } from "@/lib/settings/queries";
import { Price } from "@/components/products/price";
import { buttonClasses } from "@/components/ui/button";
import { ProductGrid } from "@/components/products/product-card";
import { WhatsAppButton } from "@/components/whatsapp/whatsapp-button";
import { Marquee, RotatingSeal, WaveDivider } from "@/components/site/decor";
import { Spotlight } from "@/components/site/spotlight";
import { ProductShowcase, type ShowcaseItem } from "@/components/site/product-showcase";
import {
  CtaBanner,
  FaqJsonLd,
  FaqList,
  FeatureGrid,
  SectionHeading,
  StepList,
} from "@/components/site/sections";

export default async function HomePage() {
  const [featured, all, categories, settings, galleryImages] = await Promise.all([
    getPublishedProducts({ featuredOnly: true, limit: 9 }),
    getPublishedProducts(),
    getCategoriesWithCounts(),
    getSiteSettings(),
    getGalleryImages(),
  ]);

  const showcase = featured.length > 0 ? featured : all;
  const withImages = showcase.filter((p) => p.primaryImage);
  const heroMain = withImages[0] ?? null;
  const heroSecond = withImages[1] ?? null;
  // Prefer a piece that has photos and isn't already the hero image.
  const spotlight = withImages.find((p) => p.id !== heroMain?.id) ?? showcase[0] ?? null;
  const gridProducts = showcase.filter((p) => p.id !== spotlight?.id).slice(0, 8);

  // Category cover images (set by the manager) win; otherwise fall back to the newest product photo.
  const coverByCategory = new Map<string, string>();
  for (const c of categories) {
    if (c.cover_public_id) coverByCategory.set(c.id, cloudinaryUrl(c.cover_public_id));
  }
  for (const p of all) {
    if (p.category && p.primaryImage && !coverByCategory.has(p.category.id)) {
      coverByCategory.set(p.category.id, p.primaryImage.url);
    }
  }

  // Photo sections lead with the manager's featured (starred) pieces, then the rest of the catalogue,
  // so newly added items such as room ideas do not take over the home page.
  const featuredIds = new Set(featured.map((p) => p.id));
  const photoPool = [...featured, ...all.filter((p) => !featuredIds.has(p.id))].filter((p) => p.primaryImage);
  const storyImages = photoPool.slice(2, 4).map((p) => p.primaryImage!.url);
  if (storyImages.length === 0) storyImages.push(...photoPool.slice(0, 2).map((p) => p.primaryImage!.url));

  // Real counts only once the catalogue is big enough to be impressive; otherwise lead with the promise.
  const brandStats = [
    { value: "100%", label: "Ethically sourced" },
    { value: "1:1", label: "Personal service" },
    { value: "Global", label: "Secure delivery" },
    { value: "Clear", label: "Honest descriptions" },
  ];
  const stats =
    all.length >= 6 && categories.length >= 2
      ? [
          { value: `${all.length}`, label: "Pieces in the collection" },
          { value: `${categories.length}`, label: "Categories to explore" },
          brandStats[0],
          brandStats[1],
        ]
      : brandStats;

  // Photo mosaic: the manager's gallery photos first, then workshop shots and catalogue photos.
  const mosaic = [
    ...galleryImages.map((g) => ({ src: g.url, alt: g.title || "Photo from our gallery", title: g.title || g.label || "From the gallery" })),
    { src: "/images/site/workshop-plaques.jpg", alt: "Walls of hand-finished wooden trophy plaques", title: "Hand-finished plaques" },
    { src: "/images/site/showroom-peacock.jpg", alt: "A mounted peacock in an elegant showroom", title: "In the showroom" },
    { src: "/images/site/workshop-plaques-2.jpg", alt: "Rows of walnut, oak and olive wood plaques", title: "Walnut, oak and olive" },
    { src: "/images/site/lion-display.jpg", alt: "A mounted lion on a wooden display base", title: "Lion on display" },
    ...photoPool.flatMap((p) => p.images.slice(0, 1).map((img) => ({ src: img.url, alt: img.alt, title: p.name }))),
  ].slice(0, 5);

  // 3D showcase photos: real products first, then gallery photos, then workshop shots (4 chapters).
  const showcaseItems: ShowcaseItem[] = [
    ...photoPool.map((p) => ({ src: p.primaryImage!.url, alt: p.primaryImage!.alt, title: p.name, href: `/products/${p.slug}` })),
    ...galleryImages.map((g) => ({ src: g.url, alt: g.title || "Gallery photo", title: g.title || settings.siteName })),
    { src: "/images/site/lion-display.jpg", alt: "A mounted lion on a wooden display base", title: "Lion on display" },
    { src: "/images/site/showroom-peacock.jpg", alt: "A mounted peacock in a showroom", title: "Peacock" },
    { src: "/images/site/workshop-plaques.jpg", alt: "Hand-finished wooden plaques", title: "Hand-finished plaques" },
    { src: "/images/site/workshop-plaques-2.jpg", alt: "Walnut, oak and olive wood plaques", title: "Walnut and oak" },
  ].slice(0, 4);

  // Category tiles adapt to how many categories exist so the grid never looks empty.
  const catCount = categories.length;
  const catGrid =
    catCount === 1
      ? "auto-rows-[16rem] sm:auto-rows-[20rem] sm:grid-cols-2"
      : catCount === 2
        ? "auto-rows-[15rem] sm:auto-rows-[20rem] sm:grid-cols-2"
        : catCount === 3
          ? "auto-rows-[15rem] sm:auto-rows-[18rem] sm:grid-cols-2 lg:grid-cols-3"
          : "auto-rows-[15rem] sm:grid-cols-2 lg:grid-cols-4";

  return (
    <>
      {/* ───────── Hero ───────── */}
      <section className="hero-surface relative overflow-hidden text-white">
        <div className="topo-light absolute inset-0" aria-hidden />
        <Spotlight />
        <div className="container-page relative grid items-center gap-16 pt-14 pb-36 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:pt-24 lg:pb-44">
          <div>
            <p className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium tracking-wide text-white/90 backdrop-blur">
              <span className="size-2 rounded-full bg-brass-light" aria-hidden />
              Fine taxidermy &amp; natural history
            </p>
            <h1 className="animate-fade-up delay-1 mt-6 text-4xl leading-[1.05] sm:text-5xl lg:text-[3.75rem]">
              Museum-quality taxidermy,{" "}
              <span className="gradient-text">ethically sourced.</span>
            </h1>
            <p className="animate-fade-up delay-2 mt-6 max-w-xl text-lg leading-relaxed text-white/75">
              A carefully curated collection of mounts, skulls and curiosities for collectors, interior
              designers and natural-history enthusiasts. Every piece is honestly described and prepared to last.
            </p>
            <ul className="animate-fade-up delay-2 mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
              {["Ethically and legally sourced", "Paperwork where required", "Secure worldwide delivery"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CircleCheck className="size-4 text-brass-light" aria-hidden /> {t}
                </li>
              ))}
            </ul>
            <div className="animate-fade-up delay-3 mt-10 flex flex-wrap gap-3">
              <Link href="/products" className={buttonClasses({ variant: "light", size: "lg" })}>
                Browse the collection <ArrowRight className="size-4" aria-hidden />
              </Link>
              <WhatsAppButton label="Enquire on WhatsApp" />
            </div>
          </div>

          {/* Arch composition */}
          <div className="animate-fade-up delay-2 relative mx-auto w-full max-w-sm lg:max-w-md">
            <div className="absolute -inset-12 rounded-full bg-[radial-gradient(closest-side,rgba(230,189,120,0.20),transparent)] blur-2xl" aria-hidden />
            <div className="arch absolute inset-0 translate-x-5 translate-y-5 border border-brass-light/45" aria-hidden />
            <div className="arch relative aspect-[4/5] overflow-hidden bg-gradient-to-b from-charcoal to-ink shadow-2xl shadow-black/50 ring-1 ring-white/20">
              {heroMain ? (
                <Link href={`/products/${heroMain.slug}`} className="group absolute inset-0">
                  <Image
                    src={heroMain.primaryImage!.url}
                    alt={heroMain.primaryImage!.alt}
                    fill
                    priority
                    sizes="(min-width: 1024px) 32vw, 80vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-6 pt-16 pb-6 text-sm font-medium">
                    {heroMain.name}
                  </span>
                </Link>
              ) : (
                <Image
                  src="/images/site/lion-display.jpg"
                  alt="A mounted lion on a wooden display base"
                  fill
                  priority
                  sizes="(min-width: 1024px) 32vw, 80vw"
                  className="-scale-x-100 object-cover object-[88%_30%]"
                />
              )}
            </div>
            {heroSecond && (
              <Link
                href={`/products/${heroSecond.slug}`}
                className="absolute top-[52%] -left-10 hidden size-32 overflow-hidden rounded-full shadow-2xl ring-8 ring-[#1b0f13] sm:block"
                aria-label={heroSecond.name}
              >
                <Image src={heroSecond.primaryImage!.url} alt="" fill sizes="144px" className="object-cover" />
              </Link>
            )}
            <RotatingSeal className="absolute -top-6 -right-6 hidden text-brass-light sm:block lg:-right-10" />
            <div className="animate-float absolute right-[-1.5rem] bottom-10 hidden items-center gap-3 rounded-xl bg-white px-4 py-3 text-ink shadow-xl sm:flex lg:-right-10">
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-moss/10 text-moss">
                <ShieldCheck className="size-5" aria-hidden />
              </span>
              <span className="text-sm leading-tight">
                <strong className="block">Honest descriptions</strong>
                <span className="text-stone">Ask us anything before you buy</span>
              </span>
            </div>
          </div>
        </div>
        <WaveDivider fill="#ffffff" />
      </section>

      {/* ───────── Stats ───────── */}
      <section aria-label="At a glance" className="relative z-10 -mt-6 sm:-mt-10">
        <dl className="container-page">
          <div className="grid grid-cols-2 gap-y-6 rounded-2xl border border-ink/5 bg-white p-6 shadow-xl shadow-ink/10 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="px-2 text-center lg:border-r lg:border-ink/10 lg:last:border-r-0">
                <dt className="sr-only">{s.label}</dt>
                <dd className="bg-gradient-to-r from-moss to-[#b0394a] bg-clip-text text-4xl font-bold text-transparent">{s.value}</dd>
                <p className="mt-1 text-sm text-stone" aria-hidden>{s.label}</p>
              </div>
            ))}
          </div>
        </dl>
      </section>

      {/* ───────── Marquee ───────── */}
      <section aria-label="Our promise" className="py-12">
        <Marquee
          items={[
            { icon: Leaf, t: "Ethically sourced" },
            { icon: FileCheck, t: "Paperwork where required" },
            { icon: Award, t: "Museum-standard craft" },
            { icon: Truck, t: "Worldwide delivery" },
            { icon: Handshake, t: "Personal service" },
            { icon: ShieldCheck, t: "Honest condition notes" },
          ].map(({ icon: Icon, t }) => (
            <>
              <Icon className="size-5 text-brass" aria-hidden />
              <span className="text-lg font-semibold tracking-tight text-charcoal">{t}</span>
              <span className="ml-8 size-1.5 rounded-full bg-moss/30" aria-hidden />
            </>
          ))}
        />
      </section>

      {/* ───────── Categories ───────── */}
      {categories.length > 0 && (
        <section aria-labelledby="categories-heading" className="container-page py-16">
          <SectionHeading
            index="01"
            eyebrow="Browse by category"
            title="Explore the collection"
            description="Find the perfect piece by category. Each section is regularly updated with new arrivals."
            action={
              <Link href="/products" className="inline-flex items-center gap-1 text-sm font-medium text-moss hover:underline">
                View everything <ArrowRight className="size-4" aria-hidden />
              </Link>
            }
          />
          <h2 id="categories-heading" className="sr-only">Categories</h2>
          <ul className={`grid gap-5 ${catGrid}`}>
            {categories.map((c, idx) => {
              const cover = coverByCategory.get(c.id);
              const big = idx === 0 && categories.length >= 5;
              const wide = catCount <= 3;
              return (
                <li key={c.id} className={big ? "lg:col-span-2 lg:row-span-2" : ""}>
                  <Link
                    href={`/categories/${c.slug}`}
                    className="card-lift group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-moss to-moss-dark p-5 text-white shadow-md"
                  >
                    {cover && (
                      <Image
                        src={cover}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                        loading="lazy"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    )}
                    <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10" aria-hidden />
                    <span className="relative flex items-start justify-between">
                      <span className="text-sm font-semibold text-white/80 tabular-nums">{String(idx + 1).padStart(2, "0")}</span>
                      <span className="inline-flex size-9 items-center justify-center rounded-full bg-white/90 text-ink transition-all group-hover:rotate-45 group-hover:bg-brass-light">
                        <ArrowUpRight className="size-4" aria-hidden />
                      </span>
                    </span>
                    <span className="relative">
                      <span className={`block font-semibold ${big || wide ? "text-3xl" : "text-xl"}`}>{c.name}</span>
                      {wide && c.description && (
                        <span className="mt-1 line-clamp-2 block max-w-md text-sm text-white/80">{c.description}</span>
                      )}
                      <span className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                        {c.productCount} {c.productCount === 1 ? "piece" : "pieces"}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
            {catCount === 1 && (
              <li>
                <Link
                  href="/products"
                  className="card-lift hero-surface group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6 text-white shadow-md"
                >
                  <span className="topo-light absolute inset-0" aria-hidden />
                  <span className="relative inline-flex size-9 items-center justify-center rounded-full bg-white/90 text-ink transition-all group-hover:rotate-45 group-hover:bg-brass-light">
                    <ArrowUpRight className="size-4" aria-hidden />
                  </span>
                  <span className="relative">
                    <span className="eyebrow">The full collection</span>
                    <span className="mt-2 block text-3xl font-semibold">See every piece</span>
                    <span className="mt-2 block max-w-xs text-sm text-white/75">
                      New arrivals are added regularly. Browse everything, or message us for a private request.
                    </span>
                  </span>
                </Link>
              </li>
            )}
          </ul>
        </section>
      )}

      {/* ───────── 3D scroll showcase ───────── */}
      <ProductShowcase
        items={showcaseItems}
        cta={
          <>
            <Link href="/products" className={buttonClasses({ variant: "light", size: "lg" })}>
              Browse the collection <ArrowRight className="size-4" aria-hidden />
            </Link>
            <WhatsAppButton label="Enquire on WhatsApp" />
          </>
        }
      />

      {/* ───────── Piece in focus ───────── */}
      {spotlight && (
        <section aria-labelledby="spot-heading" className="container-page py-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
            <div className="reveal relative">
              <div className="absolute -bottom-5 -left-5 h-full w-full rounded-[2rem] bg-gradient-to-br from-moss/15 to-brass-light/20" aria-hidden />
              <Link
                href={`/products/${spotlight.slug}`}
                className="group relative block aspect-[4/3] overflow-hidden rounded-[2rem] bg-parchment shadow-2xl shadow-ink/20"
              >
                {spotlight.primaryImage ? (
                  <Image
                    src={spotlight.primaryImage.url}
                    alt={spotlight.primaryImage.alt}
                    fill
                    loading="lazy"
                    sizes="(min-width: 1024px) 55vw, 95vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <span className="hero-surface relative flex h-full flex-col items-center justify-center gap-3 text-white/80">
                    <Image src="/images/brand/stag-mark.png" alt="" width={96} height={96} className="size-20 opacity-90" />
                    <span className="text-sm tracking-widest uppercase">Photographs coming soon</span>
                  </span>
                )}
                <span className="absolute top-5 left-5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold tracking-wide text-moss uppercase shadow">
                  Piece in focus
                </span>
              </Link>
            </div>

            <div className="reveal">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-moss">02</span>
                <span className="h-px w-8 bg-gradient-to-r from-moss to-brass-light" aria-hidden />
                <p className="eyebrow">Spotlight</p>
              </div>
              <h2 id="spot-heading" className="mt-3 text-3xl sm:text-5xl">{spotlight.name}</h2>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium">
                {spotlight.category && (
                  <span className="rounded-full bg-moss/10 px-3 py-1 text-moss">{spotlight.category.name}</span>
                )}
                {spotlight.images.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-parchment px-3 py-1 text-charcoal">
                    <Images className="size-3.5" aria-hidden /> {spotlight.images.length} {spotlight.images.length === 1 ? "photo" : "photos"}
                  </span>
                )}
              </div>
              {(spotlight.shortDescription || spotlight.description) && (
                <p className="mt-6 line-clamp-4 text-lg leading-relaxed text-stone">
                  {spotlight.shortDescription || spotlight.description}
                </p>
              )}
              <p className="mt-6 text-3xl font-bold text-moss"><Price value={spotlight.price} /></p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={`/products/${spotlight.slug}`} className={buttonClasses({ variant: "primary", size: "lg" })}>
                  View details <ArrowRight className="size-4" aria-hidden />
                </Link>
                <WhatsAppButton product={spotlight} label="Enquire" />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ───────── Featured grid ───────── */}
      {gridProducts.length > 0 && (
        <section aria-labelledby="featured-heading" className="soft-surface py-20">
          <div className="container-page">
            <SectionHeading
              index="03"
              eyebrow={featured.length > 0 ? "Featured pieces" : "New arrivals"}
              title={featured.length > 0 ? "More from the collection" : "Recently added"}
              description="Hand-picked pieces. Tap any item for full details, photographs and to enquire."
              action={
                <Link href="/products" className={buttonClasses({ variant: "outline" })}>
                  View all pieces <ArrowRight className="size-4" aria-hidden />
                </Link>
              }
            />
            <h2 id="featured-heading" className="sr-only">Featured products</h2>
            <ProductGrid products={gridProducts} />
          </div>
        </section>
      )}

      {/* ───────── Story ───────── */}
      <section aria-labelledby="story-heading" className="container-page grid items-center gap-16 py-24 lg:grid-cols-2">
        <div className="reveal relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="arch absolute inset-0 -translate-x-4 translate-y-4 border border-moss/30" aria-hidden />
          <div className="arch relative aspect-[4/5] overflow-hidden bg-gradient-to-br from-moss to-moss-dark shadow-2xl shadow-ink/25">
            <Image
              src={storyImages[0] ?? "/images/site/showroom-peacock.jpg"}
              alt={storyImages[0] ? "" : "A mounted peacock displayed in an elegant showroom"}
              fill
              loading="lazy"
              sizes="(min-width: 1024px) 40vw, 90vw"
              className="object-cover"
            />
          </div>
          {storyImages[1] && (
            <div className="absolute -right-4 -bottom-8 aspect-square w-36 overflow-hidden rounded-2xl shadow-xl ring-8 ring-white sm:w-48">
              <Image src={storyImages[1]} alt="" fill loading="lazy" sizes="192px" className="object-cover" />
            </div>
          )}
          {all.length > 0 && (
            <div className="absolute top-10 -right-3 hidden rounded-xl bg-white px-4 py-3 shadow-xl sm:block">
              <p className="text-2xl font-bold text-moss">{all.length}+</p>
              <p className="text-xs text-stone">pieces catalogued</p>
            </div>
          )}
        </div>

        <div className="reveal">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-moss">04</span>
            <span className="h-px w-8 bg-gradient-to-r from-moss to-brass-light" aria-hidden />
            <p className="eyebrow">Our story</p>
          </div>
          <h2 id="story-heading" className="mt-3 text-3xl sm:text-4xl">
            Nature, preserved with <span className="text-moss">respect and skill</span>
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-stone">
            {settings.siteName} exists to celebrate the natural world responsibly. We curate pieces for
            collectors, designers and enthusiasts, and every one is honestly described and
            prepared to last for generations.
          </p>
          <ul className="mt-6 space-y-3">
            {[
              "Never taken for taxidermy: only natural, licensed or historic sources",
              "Clear condition notes and extra photos before you commit",
              "One point of contact from first message to delivery",
            ].map((t) => (
              <li key={t} className="flex items-start gap-3 text-charcoal">
                <CircleCheck className="mt-0.5 size-5 shrink-0 text-moss" aria-hidden /> {t}
              </li>
            ))}
          </ul>
          <Link href="/about" className={buttonClasses({ variant: "secondary", size: "lg", className: "mt-8" })}>
            Read our story <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>

      {/* ───────── Workshop mosaic ───────── */}
      <section aria-labelledby="mosaic-heading" className="container-page pb-24">
        <SectionHeading
          index="05"
          eyebrow="From our workshop"
          title="Craftsmanship you can see"
          description="A glimpse of the finished pieces, the plaques and the showroom behind the collection."
          action={
            <Link href="/gallery" className={buttonClasses({ variant: "outline" })}>
              Open the gallery <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />
        <h2 id="mosaic-heading" className="sr-only">Photo gallery preview</h2>
        <ul className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[14rem] sm:gap-4 lg:auto-rows-[16rem] lg:grid-cols-4">
          {mosaic.map((m, i) => (
            <li key={m.src} className={`reveal ${i === 0 ? "col-span-2 lg:row-span-2" : ""}`}>
              <Link
                href="/gallery"
                className="group relative block h-full overflow-hidden rounded-2xl bg-parchment shadow-sm ring-1 ring-ink/5 transition-shadow duration-300 hover:shadow-xl hover:shadow-ink/15 sm:rounded-3xl"
              >
                <Image
                  src={m.src}
                  alt={m.alt}
                  fill
                  loading="lazy"
                  sizes={i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-ink/75 via-transparent to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 sm:p-5">
                  <span className="flex w-full items-center justify-between gap-2 text-sm font-medium text-white">
                    <span className="line-clamp-1">{m.title}</span>
                    <ArrowUpRight className="size-4 shrink-0" aria-hidden />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ───────── Why us: bento ───────── */}
      <section aria-labelledby="why-heading" className="container-page pb-24">
        <SectionHeading
          index="06"
          eyebrow={`Why ${settings.siteName}`}
          title="Quality, integrity and care in every piece"
          description="We combine exceptional craftsmanship with transparent sourcing, so you can buy with complete confidence."
        />
        <h2 id="why-heading" className="sr-only">Why choose us</h2>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <li className="reveal hero-surface relative overflow-hidden rounded-3xl p-8 text-white shadow-xl sm:col-span-2 lg:row-span-2">
            <div className="absolute inset-0 topo-light opacity-80" aria-hidden />
            <div className="relative flex h-full flex-col justify-between gap-10">
              <div>
                <p className="eyebrow">Our promise</p>
                <p className="mt-4 text-3xl leading-tight font-semibold sm:text-4xl">
                  Every piece tells a story. <span className="gradient-text">We make sure it is a true one.</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <WhatsAppButton label="Ask us anything" />
                <Link href="/products" className={buttonClasses({ variant: "outlineLight", size: "lg" })}>
                  View collection
                </Link>
              </div>
            </div>
          </li>
          {trustPoints.slice(0, 4).map(({ icon: Icon, title, body }, i) => (
            <li key={title} className={`reveal card-lift group rounded-3xl border border-ink/10 p-6 shadow-sm ${i % 3 === 0 ? "bg-gradient-to-br from-white to-parchment" : "bg-white"}`}>
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-moss to-[#b0394a] text-white shadow-md shadow-moss/25 transition-transform group-hover:rotate-6 group-hover:scale-110">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-lg">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone">{body}</p>
            </li>
          ))}
          {trustPoints.slice(4).map(({ icon: Icon, title, body }) => (
            <li key={title} className="reveal card-lift group flex items-start gap-4 rounded-3xl border border-ink/10 bg-white p-6 shadow-sm lg:col-span-2">
              <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brass to-[#c48a2c] text-white shadow-md shadow-brass/25 transition-transform group-hover:rotate-6 group-hover:scale-110">
                <Icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="text-lg">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-stone">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ───────── Statement band ───────── */}
      <section aria-label="Statement" className="hero-surface relative overflow-hidden py-20 text-white sm:py-28">
        <div className="topo-light absolute inset-0" aria-hidden />
        <div className="container-page relative text-center">
          <p className="text-4xl leading-[1.05] font-bold tracking-tight sm:text-6xl lg:text-7xl">
            <span className="text-outline">Crafted</span> with care.
            <br />
            <span className="gradient-text">Sourced</span> <span className="text-outline">with</span> integrity.
          </p>
          <p className="mx-auto mt-6 max-w-xl text-white/70">
            Ethical, honestly described and built to last. That is the standard behind everything in our collection.
          </p>
        </div>
      </section>

      {/* ───────── Process ───────── */}
      <section aria-labelledby="process-heading" className="soft-surface py-24">
        <div className="container-page">
          <SectionHeading
            index="07"
            eyebrow="How it works"
            title="A simple, personal buying process"
            description="There is no cart or online checkout. We handle every enquiry personally on WhatsApp."
            align="center"
          />
          <h2 id="process-heading" className="sr-only">How enquiries work</h2>
          <StepList items={enquirySteps} />
        </div>
      </section>

      {/* ───────── Services ───────── */}
      <section aria-labelledby="services-heading" className="container-page py-24">
        <SectionHeading
          index="08"
          eyebrow="Services"
          title="More than a catalogue"
          description="Beyond the pieces you see here, we help with sourcing, projects and logistics."
        />
        <h2 id="services-heading" className="sr-only">Our services</h2>
        <FeatureGrid items={services} />
      </section>

      {/* ───────── FAQ ───────── */}
      <section aria-labelledby="faq-heading" className="soft-surface py-24">
        <div className="container-page grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div className="reveal">
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-moss">09</span>
              <span className="h-px w-8 bg-gradient-to-r from-moss to-brass-light" aria-hidden />
              <p className="eyebrow">FAQ</p>
            </div>
            <h2 id="faq-heading" className="mt-3 text-3xl sm:text-4xl">Frequently asked questions</h2>
            <p className="mt-3 text-stone">
              Quick answers about sourcing, buying and delivery. Need more? Just message us.
            </p>
            <Link href="/contact" className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-moss hover:underline">
              More questions <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <FaqList items={homeFaqs} />
        </div>
        <FaqJsonLd items={homeFaqs} />
      </section>

      <CtaBanner title="Looking for something specific?" />
    </>
  );
}
