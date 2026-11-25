import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/lib/settings/queries";
import { getCategoriesWithCounts } from "@/lib/catalog/queries";
import { generalEnquiryLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/whatsapp/whatsapp-icon";

export async function SiteFooter() {
  const settings = await getSiteSettings();
  const contact = { email: settings.email, phone: settings.phone, address: settings.address, instagram: settings.instagram };
  const whatsapp = generalEnquiryLink(settings);
  const categories = (await getCategoriesWithCounts()).slice(0, 6);
  const linkClass = "text-white/70 transition-colors hover:text-white";

  return (
    <footer className="relative mt-auto bg-ink text-white/70">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-moss via-brass-light to-moss" aria-hidden />
      <div className="container-page grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link href="/" className="flex items-center gap-3 text-white">
            <span className="inline-flex size-11 items-center justify-center rounded-lg bg-white">
              <Image src="/images/brand/stag-mark.png" alt="" width={40} height={32} className="h-7 w-auto" />
            </span>
            <span className="text-lg font-semibold tracking-tight">{settings.siteName}</span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed">
            {settings.tagline}. A curated collection of taxidermy, skulls and natural-history curiosities for
            collectors, designers and enthusiasts.
          </p>
          {contact.instagram && (
            <a href={contact.instagram} target="_blank" rel="noopener noreferrer" className={`mt-4 inline-block text-sm ${linkClass}`}>
              Follow us on Instagram
            </a>
          )}
        </div>

        <nav aria-label="Footer">
          <h2 className="text-sm font-semibold tracking-wide text-white uppercase">Company</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {siteConfig.nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClass}>{item.label}</Link>
              </li>
            ))}
            <li>
              <Link href="/privacy-policy" className={linkClass}>Privacy Policy</Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Collection categories">
          <h2 className="text-sm font-semibold tracking-wide text-white uppercase">Collection</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/products" className={linkClass}>All pieces</Link>
            </li>
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={`/categories/${c.slug}`} className={linkClass}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-semibold tracking-wide text-white uppercase">Contact</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {whatsapp && (
              <li>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${linkClass}`}>
                  <WhatsAppIcon className="size-4" /> WhatsApp enquiries
                </a>
              </li>
            )}
            {contact.email && (
              <li>
                <a href={`mailto:${contact.email}`} className={`inline-flex items-center gap-2 ${linkClass}`}>
                  <Mail className="size-4" aria-hidden /> {contact.email}
                </a>
              </li>
            )}
            {contact.phone && (
              <li>
                <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className={`inline-flex items-center gap-2 ${linkClass}`}>
                  <Phone className="size-4" aria-hidden /> {contact.phone}
                </a>
              </li>
            )}
            {contact.address && (
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /> {contact.address}
              </li>
            )}
          </ul>
          {settings.businessHours.length > 0 && (
            <p className="mt-5 space-y-0.5 text-xs leading-relaxed text-white/50">
              {settings.businessHours.slice(0, 3).map((h) => (
                <span key={h.days} className="block">
                  {h.days}: {h.hours}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>

      <div className="topo-light relative overflow-hidden border-t border-white/10" aria-hidden>
        <p className="text-outline select-none px-4 text-center text-[clamp(1.75rem,7.4vw,7rem)] leading-none font-bold tracking-tight whitespace-nowrap opacity-40">
          Exclusively Taxidermy
        </p>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-white/50 sm:flex-row sm:justify-between">
          <p>
            © <CopyrightYear /> {settings.siteName}. All rights reserved.
          </p>
          <p>All specimens are ethically and legally sourced.</p>
        </div>
      </div>
    </footer>
  );
}

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}
