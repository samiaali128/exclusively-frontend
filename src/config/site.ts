import type { SiteSettings } from "@/types/settings";

/**
 * Static site configuration. Everything a manager can change (contact details,
 * currency, hours, business name, ...) lives in the database instead; see
 * `getSiteSettings()` in src/lib/settings/queries.ts.
 */

function trimTrailingSlash(url: string) {
  return url.replace(/\/+$/, "");
}

export const siteConfig = {
  /** Public canonical URL, used for sitemap, canonical links and WhatsApp product links. */
  url: trimTrailingSlash(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  nav: [
    { href: "/", label: "Home" },
    { href: "/products", label: "Collection" },
    { href: "/gallery", label: "Gallery" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
    { href: "/order", label: "Order" },
  ],
} as const;

/** Used until a manager saves their own settings (and when Supabase is not configured). */
export const defaultSettings: SiteSettings = {
  siteName: "Exclusively Taxidermy",
  tagline: "Museum-quality taxidermy, ethically sourced",
  description:
    "A curated collection of ethically sourced, museum-quality taxidermy, skulls and natural-history curiosities. Enquire about any piece directly on WhatsApp.",
  whatsappNumber: "",
  email: "",
  phone: "",
  address: "",
  instagram: "",
  tiktok: "",
  facebook: "",
  bankDetails: "",
  currency: "GBP",
  locale: "en-GB",
  businessHours: [
    { days: "Mon – Fri", hours: "09:00 – 18:00" },
    { days: "Saturday", hours: "10:00 – 16:00" },
    { days: "Sunday", hours: "Closed" },
  ],
};

export function absoluteUrl(path = "/") {
  return `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;
}
