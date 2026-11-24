import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { defaultSettings } from "@/config/site";
import { SETTINGS_TAG } from "@/lib/catalog/tags";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import type { SiteSettings } from "@/types/settings";
import { mapSettings } from "./mappers";

/** Public, cached read of the manager-editable settings. Invalidated by the dashboard on save. */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife({ stale: 300, revalidate: 900, expire: 86400 });
  if (!isSupabaseConfigured) return defaultSettings;

  const { data, error } = await createPublicClient().from("site_settings").select("*").eq("id", true).maybeSingle();
  if (error) throw new Error(`Failed to load site settings: ${error.message}`);
  return data ? mapSettings(data) : defaultSettings;
}
