"use client";

import { useActionState, useState } from "react";
import { Plus, Trash } from "lucide-react";
import { CURRENCIES, LOCALES, MAX_HOURS_ROWS } from "@/config/settings-options";
import { saveSettings, type SettingsFormState } from "@/lib/admin/actions/settings";
import type { SiteSettings } from "@/types/settings";
import { Panel } from "./admin-page-header";
import { FieldError, FormMessage } from "./form-message";
import { SubmitButton } from "./submit-button";

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, action] = useActionState<SettingsFormState, FormData>(saveSettings, null);
  const [hours, setHours] = useState(settings.businessHours.length ? settings.businessHours : [{ days: "", hours: "" }]);
  const errors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const bad = (field: string) => (errors[field] ? { "aria-invalid": true as const } : {});

  const currencyKnown = CURRENCIES.some((c) => c.code === settings.currency);
  const localeKnown = LOCALES.some((l) => l.code === settings.locale);

  return (
    <form action={action} className="space-y-6">
      {state && !state.ok && <FormMessage type="error">{state.error}</FormMessage>}
      {state?.ok && state.message && <FormMessage type="success">{state.message}</FormMessage>}

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Business">
          <div className="space-y-5">
            <div>
              <label htmlFor="site_name" className="field-label">Business name *</label>
              <input id="site_name" name="site_name" required maxLength={80} defaultValue={settings.siteName} className="field-input" {...bad("site_name")} />
              <FieldError id="site_name-error" message={errors.site_name} />
            </div>
            <div>
              <label htmlFor="tagline" className="field-label">Tagline</label>
              <input id="tagline" name="tagline" maxLength={120} defaultValue={settings.tagline} className="field-input" {...bad("tagline")} />
              <p className="field-hint">Shown in the footer and in search results.</p>
              <FieldError id="tagline-error" message={errors.tagline} />
            </div>
            <div>
              <label htmlFor="description" className="field-label">Site description</label>
              <textarea id="description" name="description" rows={3} maxLength={320} defaultValue={settings.description} className="field-input" {...bad("description")} />
              <p className="field-hint">Used by search engines and when the site is shared (max 320 characters).</p>
              <FieldError id="description-error" message={errors.description} />
            </div>
          </div>
        </Panel>

        <Panel title="Contact details">
          <div className="space-y-5">
            <div>
              <label htmlFor="whatsapp_number" className="field-label">WhatsApp number</label>
              <input
                id="whatsapp_number"
                name="whatsapp_number"
                inputMode="tel"
                placeholder="e.g. +44 1234 567890"
                defaultValue={settings.whatsappNumber ? `+${settings.whatsappNumber}` : ""}
                className="field-input"
                {...bad("whatsapp_number")}
              />
              <p className="field-hint">With the country code. All “Enquire on WhatsApp” buttons use this number. Leave blank to hide them.</p>
              <FieldError id="whatsapp_number-error" message={errors.whatsapp_number} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="contact_email" className="field-label">Email</label>
                <input id="contact_email" name="contact_email" type="email" maxLength={254} defaultValue={settings.email} className="field-input" {...bad("contact_email")} />
                <FieldError id="contact_email-error" message={errors.contact_email} />
              </div>
              <div>
                <label htmlFor="contact_phone" className="field-label">Phone</label>
                <input id="contact_phone" name="contact_phone" maxLength={40} defaultValue={settings.phone} className="field-input" placeholder="+92 300 1234567" {...bad("contact_phone")} />
                <p className="field-hint">For two numbers, separate them with a comma.</p>
                <FieldError id="contact_phone-error" message={errors.contact_phone} />
              </div>
            </div>
            <div>
              <label htmlFor="contact_address" className="field-label">Address / viewing information</label>
              <input id="contact_address" name="contact_address" maxLength={200} defaultValue={settings.address} className="field-input" placeholder="e.g. By appointment only" {...bad("contact_address")} />
              <FieldError id="contact_address-error" message={errors.contact_address} />
            </div>
          </div>
        </Panel>

        <Panel title="Social media">
          <div className="space-y-5">
            <p className="text-sm text-stone">Icons for these appear in the website footer and on the contact page. Leave a link blank to hide its icon.</p>
            <div>
              <label htmlFor="instagram_url" className="field-label">Instagram link</label>
              <input id="instagram_url" name="instagram_url" inputMode="url" maxLength={300} defaultValue={settings.instagram} className="field-input" placeholder="https://instagram.com/yourname" {...bad("instagram_url")} />
              <FieldError id="instagram_url-error" message={errors.instagram_url} />
            </div>
            <div>
              <label htmlFor="tiktok_url" className="field-label">TikTok link</label>
              <input id="tiktok_url" name="tiktok_url" inputMode="url" maxLength={300} defaultValue={settings.tiktok} className="field-input" placeholder="https://www.tiktok.com/@yourname" {...bad("tiktok_url")} />
              <FieldError id="tiktok_url-error" message={errors.tiktok_url} />
            </div>
            <div>
              <label htmlFor="facebook_url" className="field-label">Facebook link</label>
              <input id="facebook_url" name="facebook_url" inputMode="url" maxLength={300} defaultValue={settings.facebook} className="field-input" placeholder="https://www.facebook.com/yourpage" {...bad("facebook_url")} />
              <FieldError id="facebook_url-error" message={errors.facebook_url} />
            </div>
          </div>
        </Panel>

        <Panel title="Payments">
          <div>
            <label htmlFor="bank_details" className="field-label">Bank transfer details</label>
            <textarea
              id="bank_details"
              name="bank_details"
              rows={5}
              maxLength={600}
              defaultValue={settings.bankDetails}
              className="field-input font-mono text-sm"
              placeholder={"Account title: …\nBank: …\nAccount number: …\nIBAN: …"}
              {...bad("bank_details")}
            />
            <p className="field-hint">
              Shown to customers who choose “Bank transfer”, on the order confirmation after they place an order. Leave blank to hide it.
            </p>
            <FieldError id="bank_details-error" message={errors.bank_details} />
          </div>
        </Panel>

        <Panel title="Prices">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="currency" className="field-label">Currency</label>
              <select id="currency" name="currency" defaultValue={settings.currency} className="field-input" {...bad("currency")}>
                {!currencyKnown && <option value={settings.currency}>{settings.currency}</option>}
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
              <FieldError id="currency-error" message={errors.currency} />
            </div>
            <div>
              <label htmlFor="locale" className="field-label">Number format</label>
              <select id="locale" name="locale" defaultValue={settings.locale} className="field-input" {...bad("locale")}>
                {!localeKnown && <option value={settings.locale}>{settings.locale}</option>}
                {LOCALES.map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
              <FieldError id="locale-error" message={errors.locale} />
            </div>
          </div>
          <p className="field-hint mt-3">Applies to every product price on the website. Prices stay optional per product.</p>
        </Panel>

        <Panel title="Opening hours">
          <div className="space-y-3">
            {hours.map((row, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  name={`hours_days_${i}`}
                  aria-label={`Days, row ${i + 1}`}
                  placeholder="Mon – Fri"
                  maxLength={40}
                  defaultValue={row.days}
                  className="field-input w-2/5"
                />
                <input
                  name={`hours_time_${i}`}
                  aria-label={`Times, row ${i + 1}`}
                  placeholder="09:00 – 18:00"
                  maxLength={80}
                  defaultValue={row.hours}
                  className="field-input flex-1"
                />
                <button
                  type="button"
                  onClick={() => setHours((h) => h.filter((_, idx) => idx !== i))}
                  className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-danger hover:bg-danger/10"
                  aria-label={`Remove row ${i + 1}`}
                >
                  <Trash className="size-4" />
                </button>
              </div>
            ))}
            {hours.length < MAX_HOURS_ROWS && (
              <button
                type="button"
                onClick={() => setHours((h) => [...h, { days: "", hours: "" }])}
                className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-moss hover:underline"
              >
                <Plus className="size-4" aria-hidden /> Add a row
              </button>
            )}
            <FieldError id="business_hours-error" message={errors.business_hours} />
          </div>
        </Panel>
      </div>

      <div className="flex justify-end">
        <SubmitButton pendingLabel="Saving…">Save settings</SubmitButton>
      </div>
    </form>
  );
}
