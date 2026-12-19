export type BusinessHours = { days: string; hours: string };

/** Manager-editable business settings (stored in the `site_settings` table). */
export type SiteSettings = {
  siteName: string;
  tagline: string;
  description: string;
  /** Digits only, international format. Empty means WhatsApp is not set up. */
  whatsappNumber: string;
  email: string;
  phone: string;
  address: string;
  instagram: string;
  tiktok: string;
  facebook: string;
  /** Shown to customers who choose bank transfer. Empty hides it. */
  bankDetails: string;
  currency: string;
  locale: string;
  businessHours: BusinessHours[];
};
