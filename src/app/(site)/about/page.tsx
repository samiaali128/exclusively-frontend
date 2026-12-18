import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSiteSettings } from "@/lib/settings/queries";
import { enquirySteps, services, trustPoints } from "@/config/content";
import { PageHeader } from "@/components/site/page-header";
import { buttonClasses } from "@/components/ui/button";
import { WhatsAppButton } from "@/components/whatsapp/whatsapp-button";
import { CtaBanner, FeatureGrid, SectionHeading, StepList } from "@/components/site/sections";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: "About Us",
    description: `Learn about ${settings.siteName}: our approach to ethical sourcing, craftsmanship and personal service.`,
    alternates: { canonical: "/about" },
  };
}

const principles = [
  { value: "Ethical", label: "No animal is ever taken for taxidermy" },
  { value: "Open", label: "Paperwork questions answered before you buy" },
  { value: "Lasting", label: "Archival materials and careful preparation" },
  { value: "Personal", label: "Direct contact from enquiry to delivery" },
];

export default async function AboutPage() {
  const settings = await getSiteSettings();
  return (
    <>
      <PageHeader eyebrow="About us" title={`About ${settings.siteName}`} breadcrumbs={[{ label: "About" }]}>
        <p>{settings.tagline}. A trusted source of exceptional pieces for collectors and designers.</p>
      </PageHeader>

      <section className="container-page grid gap-12 py-16 lg:grid-cols-[1.4fr_1fr]">
        <div className="prose-body space-y-4 text-base leading-relaxed text-charcoal sm:text-lg">
          <h2 className="text-3xl">Our story</h2>
          <p>
            {settings.siteName} was founded on a simple belief: the natural world deserves to be celebrated
            with care, honesty and skill. Taxidermy, done well, preserves that wonder, allowing us to study,
            admire and live alongside remarkable creatures long after their lives have ended.
          </p>
          <p>
            Our collection is curated for private collectors, interior designers, hospitality and retail
            projects, film and photography studios, and anyone who appreciates natural history. Each piece
            is selected for its quality, character and provenance.
          </p>
          <p>
            We do not operate an online checkout. Every enquiry is handled personally, so we can answer
            questions about a specimen&rsquo;s history, condition, paperwork and delivery before you commit.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/products" className={buttonClasses({ variant: "secondary", size: "lg" })}>
              Browse the collection
            </Link>
            <WhatsAppButton label="Talk to us" />
          </div>
        </div>

        <aside className="h-fit rounded-2xl border border-ink/10 bg-gradient-to-br from-parchment to-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl">Our principles</h2>
          <dl className="mt-5 space-y-5">
            {principles.map((p) => (
              <div key={p.value}>
                <dt className="text-lg font-semibold text-moss">{p.value}</dt>
                <dd className="text-sm text-stone">{p.label}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </section>

      <section aria-labelledby="workshop-heading" className="container-page py-16">
        <SectionHeading
          eyebrow="Behind the scenes"
          title="Crafted by hand, mounted to last"
          description="Every trophy is finished on a hand-selected wooden plaque in our own workshop."
        />
        <h2 id="workshop-heading" className="sr-only">Our workshop</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {[
            { src: "/images/site/workshop-plaques.jpg", alt: "Walls of hand-finished wooden trophy plaques in different woods and shapes" },
            { src: "/images/site/workshop-plaques-2.jpg", alt: "Rows of walnut, oak and olive wood display plaques in the workshop" },
          ].map((img) => (
            <div key={img.src} className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-lg shadow-ink/15">
              <Image src={img.src} alt={img.alt} fill loading="lazy" sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="values-heading" className="soft-surface py-16">
        <div className="container-page">
          <SectionHeading
            eyebrow="What we stand for"
            title="Our commitments to you"
            description="These standards apply to every piece we list and every customer we work with."
          />
          <h2 id="values-heading" className="sr-only">Commitments</h2>
          <FeatureGrid items={trustPoints} />
        </div>
      </section>

      <section aria-labelledby="services-heading" className="container-page py-16">
        <SectionHeading eyebrow="Services" title="How we can help" />
        <h2 id="services-heading" className="sr-only">Services</h2>
        <FeatureGrid items={services} />
      </section>

      <section aria-labelledby="process-heading" className="soft-surface py-16">
        <div className="container-page">
          <SectionHeading
            eyebrow="Process"
            title="From enquiry to delivery"
            description="A straightforward, transparent process with a real person at every step."
          />
          <h2 id="process-heading" className="sr-only">Process</h2>
          <StepList items={enquirySteps} />
        </div>
      </section>

      <CtaBanner title="Have a question about a piece?" />
    </>
  );
}
