"use server";

import { refresh, updateTag } from "next/cache";
import { authorizeManager } from "@/lib/admin/auth";
import { CURRENCIES, LOCALES, MAX_HOURS_ROWS } from "@/config/settings-options";
import { SETTINGS_TAG } from "@/lib/catalog/tags";
import { FieldErrors, readText, sanitizeText } from "@/lib/validation";
import { toErrorResult } from "./shared";
import type { ActionResult } from "@/types/catalog";

export type SettingsFormState = ActionResult | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function saveSettings(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  try {
    const { supabase } = await authorizeManager();
    const errors = new FieldErrors();

    const siteName = readText(formData, "site_name", { label: "Business name", required: true, max: 80 }, errors);
    const tagline = readText(formData, "tagline", { label: "Tagline", max: 120 }, errors);
    const description = readText(formData, "description", { label: "Description", max: 320 }, errors);

    // WhatsApp: accept "+44 1234 567890" style input, store digits only (international format).
    const whatsappRaw = sanitizeText(formData.get("whatsapp_number"));
    let whatsapp = "";
    if (whatsappRaw) {
      if (!/^[+\d\s().-]+$/.test(whatsappRaw)) {
        errors.add("whatsapp_number", "Use digits only, with the country code (e.g. 44 1234 567890).");
      } else {
        whatsapp = whatsappRaw.replace(/\D/g, "");
        if (whatsapp.length < 8 || whatsapp.length > 15) {
          errors.add("whatsapp_number", "Enter the full number including the country code (8 to 15 digits).");
        } else if (whatsapp.startsWith("0")) {
          errors.add("whatsapp_number", "Start with the country code, not a leading 0 (e.g. 44…, not 07…).");
        }
      }
    }

    const email = sanitizeText(formData.get("contact_email")).toLowerCase();
    if (email && (email.length > 254 || !EMAIL_RE.test(email))) errors.add("contact_email", "Enter a valid email address.");

    const phone = readText(formData, "contact_phone", { label: "Phone", max: 40 }, errors);
    const address = readText(formData, "contact_address", { label: "Address", max: 200 }, errors);

    let instagram = sanitizeText(formData.get("instagram_url"));
    if (instagram) {
      if (!/^https?:\/\//i.test(instagram)) instagram = `https://${instagram}`;
      try {
        const url = new URL(instagram);
        if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("protocol");
        url.protocol = "https:";
        instagram = url.toString();
        if (instagram.length > 300) errors.add("instagram_url", "That link is too long.");
      } catch {
        errors.add("instagram_url", "Enter a valid link, e.g. https://instagram.com/yourname");
        instagram = "";
      }
    }

    const currency = sanitizeText(formData.get("currency")).toUpperCase();
    if (!CURRENCIES.some((c) => c.code === currency)) errors.add("currency", "Choose a currency from the list.");

    const locale = sanitizeText(formData.get("locale"));
    if (!LOCALES.some((l) => l.code === locale)) errors.add("locale", "Choose a locale from the list.");

    const hours: { days: string; hours: string }[] = [];
    for (let i = 0; i < MAX_HOURS_ROWS; i++) {
      const days = sanitizeText(formData.get(`hours_days_${i}`));
      const time = sanitizeText(formData.get(`hours_time_${i}`));
      if (!days && !time) continue;
      if (!days || !time) {
        errors.add("business_hours", "Each opening-hours row needs both the days and the times.");
        continue;
      }
      if (days.length > 40 || time.length > 80) {
        errors.add("business_hours", "Opening-hours text is too long.");
        continue;
      }
      hours.push({ days, hours: time });
    }

    if (errors.hasErrors) {
      return { ok: false, error: "Please correct the highlighted fields.", fieldErrors: errors.errors };
    }

    const { error } = await supabase.from("site_settings").upsert(
      {
        id: true,
        site_name: siteName,
        tagline,
        description,
        whatsapp_number: whatsapp,
        contact_email: email,
        contact_phone: phone,
        contact_address: address,
        instagram_url: instagram,
        currency,
        locale,
        business_hours: hours,
      },
      { onConflict: "id" },
    );
    if (error) throw error;

    updateTag(SETTINGS_TAG);
    refresh();
    return { ok: true, message: "Settings saved. The website has been updated." };
  } catch (error) {
    return toErrorResult(error, "Could not save the settings.");
  }
}
