import { absoluteUrl } from "@/config/site";
import type { SiteSettings } from "@/types/settings";

type WhatsAppSettings = Pick<SiteSettings, "whatsappNumber" | "siteName">;

/** Standard WhatsApp Click-to-Chat link: https://wa.me/<number>?text=<message>. Null when no number is set. */
export function whatsappLink(settings: Pick<SiteSettings, "whatsappNumber">, message?: string): string | null {
  if (!settings.whatsappNumber) return null;
  const base = `https://wa.me/${settings.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function generalEnquiryLink(settings: WhatsAppSettings): string | null {
  return whatsappLink(settings, `Hello ${settings.siteName}, I would like to make an enquiry about your collection.`);
}

export function productEnquiryLink(settings: WhatsAppSettings, product: { name: string; slug: string }): string | null {
  const url = absoluteUrl(`/products/${product.slug}`);
  return whatsappLink(
    settings,
    `Hello ${settings.siteName}, I'm interested in "${product.name}".\n${url}\n\nCould you share more details?`,
  );
}
