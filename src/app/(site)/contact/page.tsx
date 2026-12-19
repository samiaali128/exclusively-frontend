import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { contactFaqs, enquirySteps } from "@/config/content";
import { getSiteSettings } from "@/lib/settings/queries";
import { phoneNumbers } from "@/lib/format";
import { PageHeader } from "@/components/site/page-header";
import { WhatsAppButton } from "@/components/whatsapp/whatsapp-button";
import { WhatsAppIcon } from "@/components/whatsapp/whatsapp-icon";
import { SocialLinks, socialLinks } from "@/components/site/social-icons";
import { FaqJsonLd, FaqList, SectionHeading, StepList } from "@/components/site/sections";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: "Contact Us",
    description: `Contact ${settings.siteName} on WhatsApp, by email or phone about any piece in our collection.`,
    alternates: { canonical: "/contact" },
  };
}

type Method = { icon: React.ReactNode; label: string; value: string; href?: string; links?: { label: string; href: string }[]; note?: string };

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const contact = { email: settings.email, phone: settings.phone, address: settings.address };
  const whatsappNumber = settings.whatsappNumber;

  const methods = [
    whatsappNumber && {
      icon: <WhatsAppIcon className="size-5" />,
      label: "WhatsApp",
      value: `+${whatsappNumber}`,
      note: "Fastest response, usually within one working day.",
    },
    contact.email && {
      icon: <Mail className="size-5" aria-hidden />,
      label: "Email",
      value: contact.email,
      href: `mailto:${contact.email}`,
      note: "For detailed requests and documents.",
    },
    phoneNumbers(contact.phone).length > 0 && {
      icon: <Phone className="size-5" aria-hidden />,
      label: "Phone",
      value: contact.phone,
      links: phoneNumbers(contact.phone),
      note: "During business hours.",
    },
    contact.address && {
      icon: <MapPin className="size-5" aria-hidden />,
      label: "Viewings",
      value: contact.address,
      note: "Please book ahead.",
    },
  ].filter(Boolean) as Method[];

  return (
    <>
      <PageHeader eyebrow="Get in touch" title="Contact us" breadcrumbs={[{ label: "Contact" }]}>
        <p>
          Whether you are enquiring about a specific piece, commissioning work or simply have a question,
          we&rsquo;d be delighted to hear from you.
        </p>
      </PageHeader>

      <section className="container-page grid gap-8 py-14 lg:grid-cols-[1fr_1.2fr]">
        <div className="rounded-2xl bg-gradient-to-br from-moss to-moss-dark p-8 text-white shadow-xl shadow-moss/20 sm:p-10">
          <h2 className="text-2xl sm:text-3xl">Message us on WhatsApp</h2>
          <p className="mt-3 leading-relaxed text-white/80">
            Tap the button to start a chat. On a product page, use &ldquo;Enquire on WhatsApp&rdquo; and
            we&rsquo;ll know exactly which piece you mean.
          </p>
          <div className="mt-8">
            <WhatsAppButton />
          </div>
          {!whatsappNumber && <p className="mt-4 text-sm text-white/70">WhatsApp contact is not configured yet.</p>}
          <div className="mt-8 border-t border-white/20 pt-6">
            <h3 className="flex items-center gap-2 text-base font-semibold">
              <Clock className="size-4" aria-hidden /> Business hours
            </h3>
            <dl className="mt-3 space-y-1.5 text-sm text-white/80">
              {settings.businessHours.map((h) => (
                <div key={h.days} className="flex justify-between gap-4">
                  <dt>{h.days}</dt>
                  <dd className="text-right">{h.hours}</dd>
                </div>
              ))}
            </dl>
          </div>
          {socialLinks(settings).length > 0 && (
            <div className="mt-8 border-t border-white/20 pt-6">
              <h3 className="text-base font-semibold">Follow us</h3>
              <SocialLinks settings={settings} className="mt-3" buttonClassName="bg-white/15 text-white hover:bg-white/25" />
            </div>
          )}
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {methods.map((m) => (
            <li key={m.label} className="card-lift reveal rounded-xl border border-ink/10 bg-white p-6 shadow-sm">
              <span className="inline-flex size-11 items-center justify-center rounded-lg bg-moss/10 text-moss">
                {m.icon}
              </span>
              <h3 className="mt-4 text-sm font-semibold tracking-wide text-stone uppercase">{m.label}</h3>
              {m.links ? (
                m.links.map((l) => (
                  <a key={l.href} href={l.href} className="mt-1 block text-lg font-medium hover:text-moss">{l.label}</a>
                ))
              ) : m.href ? (
                <a href={m.href} className="mt-1 block break-words text-lg font-medium hover:text-moss">{m.value}</a>
              ) : (
                <p className="mt-1 text-lg font-medium">{m.value}</p>
              )}
              {m.note && <p className="mt-1 text-sm text-stone">{m.note}</p>}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="steps-heading" className="soft-surface py-16">
        <div className="container-page">
          <SectionHeading eyebrow="What happens next" title="How your enquiry is handled" />
          <h2 id="steps-heading" className="sr-only">Enquiry steps</h2>
          <StepList items={enquirySteps} />
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="container-page py-16">
        <SectionHeading eyebrow="FAQ" title="Common questions" />
        <h2 id="faq-heading" className="sr-only">Frequently asked questions</h2>
        <div className="mx-auto max-w-3xl">
          <FaqList items={contactFaqs} />
        </div>
        <FaqJsonLd items={contactFaqs} />
      </section>
    </>
  );
}
