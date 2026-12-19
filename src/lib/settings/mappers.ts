import { defaultSettings } from "@/config/site";
import type { Tables } from "@/types/database";
import type { BusinessHours, SiteSettings } from "@/types/settings";

function parseHours(value: unknown): BusinessHours[] {
  if (!Array.isArray(value)) return defaultSettings.businessHours;
  return value
    .filter((row): row is { days: string; hours: string } => {
      return typeof row === "object" && row !== null && typeof (row as BusinessHours).days === "string" && typeof (row as BusinessHours).hours === "string";
    })
    .map((row) => ({ days: row.days, hours: row.hours }));
}

export function mapSettings(row: Tables<"site_settings">): SiteSettings {
  return {
    siteName: row.site_name,
    tagline: row.tagline,
    description: row.description,
    whatsappNumber: row.whatsapp_number,
    email: row.contact_email,
    phone: row.contact_phone,
    address: row.contact_address,
    instagram: row.instagram_url,
    // `?? ""` keeps the site working until the 20261219 migration has been run.
    tiktok: row.tiktok_url ?? "",
    facebook: row.facebook_url ?? "",
    bankDetails: row.bank_details ?? "",
    currency: row.currency,
    locale: row.locale,
    businessHours: parseHours(row.business_hours),
  };
}
