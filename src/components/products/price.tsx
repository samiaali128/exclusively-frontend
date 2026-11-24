import { formatPrice } from "@/lib/format";
import { getSiteSettings } from "@/lib/settings/queries";

/** Formats a price with the currency and locale the manager chose in Settings. */
export async function Price({ value, fallback = "Price on request" }: { value: number | null; fallback?: string }) {
  const settings = await getSiteSettings();
  return <>{formatPrice(value, settings) ?? fallback}</>;
}
