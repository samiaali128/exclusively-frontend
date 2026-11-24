import type { SiteSettings } from "@/types/settings";

type MoneyFormat = Pick<SiteSettings, "currency" | "locale">;

export function formatPrice(price: number | null, { currency, locale }: MoneyFormat): string | null {
  if (price === null || Number.isNaN(price)) return null;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: Number.isInteger(price) ? 0 : 2,
    }).format(price);
  } catch {
    return `${currency} ${price.toFixed(2)}`;
  }
}

export function formatDate(iso: string, locale = "en-GB"): string {
  try {
    return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

/** Split plain text into paragraphs for safe rendering (no HTML is interpreted). */
export function toParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}
