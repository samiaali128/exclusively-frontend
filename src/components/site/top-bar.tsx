import { Clock, Mail, Phone } from "lucide-react";
import { getSiteSettings } from "@/lib/settings/queries";
import { phoneNumbers } from "@/lib/format";
import { generalEnquiryLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/whatsapp/whatsapp-icon";
import { SocialIcon, socialLinks } from "./social-icons";

export async function TopBar() {
  const settings = await getSiteSettings();
  const whatsapp = generalEnquiryLink(settings);
  const hours = settings.businessHours.slice(0, 2).map((h) => `${h.days}: ${h.hours}`).join(" · ");

  return (
    <div className="hidden bg-ink text-xs text-white/80 md:block">
      <div className="container-page flex h-9 items-center justify-between">
        <p className="flex items-center gap-1.5">
          {hours && (
            <>
              <Clock className="size-3.5" aria-hidden /> {hours}
            </>
          )}
        </p>
        <ul className="flex items-center gap-6">
          {phoneNumbers(settings.phone).map((phone) => (
            <li key={phone.href}>
              <a href={phone.href} className="inline-flex items-center gap-1.5 hover:text-white">
                <Phone className="size-3.5" aria-hidden /> {phone.label}
              </a>
            </li>
          ))}
          {settings.email && (
            <li>
              <a href={`mailto:${settings.email}`} className="inline-flex items-center gap-1.5 hover:text-white">
                <Mail className="size-3.5" aria-hidden /> {settings.email}
              </a>
            </li>
          )}
          {whatsapp && (
            <li>
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-white">
                <WhatsAppIcon className="size-3.5" /> WhatsApp us
              </a>
            </li>
          )}
          {socialLinks(settings).map((link) => (
            <li key={link.network} className="-ml-3">
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${settings.siteName} on ${link.label}`}
                title={link.label}
                className="inline-flex items-center hover:text-white"
              >
                <SocialIcon network={link.network} className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
