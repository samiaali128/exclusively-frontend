import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  CircleCheck,
  Feather,
  FileCheck,
  Handshake,
  Images,
  Leaf,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { enquirySteps, homeFaqs, services, trustPoints } from "@/config/content";
import { getCategoriesWithCounts, getPublishedProducts } from "@/lib/catalog/queries";
import { cloudinaryUrl } from "@/lib/cloudinary/shared";
import { getSiteSettings } from "@/lib/settings/queries";
import { Price } from "@/components/products/price";
import { buttonClasses } from "@/components/ui/button";
import { ProductGrid } from "@/components/products/product-card";
import { WhatsAppButton } from "@/components/whatsapp/whatsapp-button";
import { Marquee, RotatingSeal, WaveDivider } from "@/components/site/decor";
import { Spotlight } from "@/components/site/spotlight";
import {
  CtaBanner,
  FaqJsonLd,
  FaqList,
  FeatureGrid,
  SectionHeading,
  StepList,
} from "@/components/site/sections";

export default async function HomePage() {
  const [featured, all, categories, settings] = await Promise.all([
    getPublishedProducts({ featuredOnly: true, limit: 9 }),
    getPublishedProducts(),
    getCategoriesWithCounts(),
    getSiteSettings(),
  ]);

  const showcase = featured.length > 0 ? featured : all;
  const withImages = showcase.filter((p) => p.primaryImage);
  const heroMain = withImages[0] ?? null;
  const heroSecond = withImages[1] ?? null;
  const spotlight = showcase[0] ?? null;
  const gridProducts = showcase.slice(spotlight ? 1 : 0, 9).slice(0, 8);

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

  const storyImages = all.filter((p) => p.primaryImage).slice(2, 4).map((p) => p.primaryImage!.url);
  if (storyImages.length === 0) storyImages.push(...all.filter((p) => p.primaryImage).slice(0, 2).map((p) => p.primaryImage!.url));

  const stats = [
    { value: all.length, label: "Pieces in the collection" },
    { value: categories.length, label: "Categories to explore" },
    { value: "100%", label: "Ethically sourced" },
    { value: "1:1", label: "Personal service" },
  ];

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
              designers and natural-history enthusiasts. Every piece is documented and prepared to last.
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
                <strong className="block">Documented provenance</strong>
                <span className="text-stone">Paperwork supplied</span>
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
            { icon: FileCheck, t: "Documented provenance" },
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
          <ul className="grid auto-rows-[15rem] gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c, idx) => {
              const cover = coverByCategory.get(c.id);
              const big = idx === 0 && categories.length >= 5;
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
                      <span className={`block font-semibold ${big ? "text-3xl" : "text-xl"}`}>{c.name}</span>
                      <span className="mt-1 block text-sm text-white/80">
                        {c.productCount} {c.productCount === 1 ? "piece" : "pieces"}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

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
                  <span className="flex h-full items-center justify-center text-stone">
                    <Feather className="size-14" aria-hidden />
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
                <span className="inline-flex items-center gap-1 rounded-full bg-parchment px-3 py-1 text-charcoal">
                  <Images className="size-3.5" aria-hidden /> {spotlight.images.length} photos
                </span>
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
            collectors, designers and enthusiasts, and every one is documented, honestly described and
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

      {/* ───────── Why us: bento ───────── */}
      <section aria-labelledby="why-heading" className="container-page pb-24">
        <SectionHeading
          index="05"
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
            Ethical, documented and built to last. That is the standard behind everything in our collection.
          </p>
        </div>
      </section>

      {/* ───────── Process ───────── */}
      <section aria-labelledby="process-heading" className="soft-surface py-24">
        <div className="container-page">
          <SectionHeading
            index="06"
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
          index="07"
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
              <span className="text-sm font-bold text-moss">08</span>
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
