-- =============================================================================
-- Site settings: TikTok and Facebook links, and bank transfer details
--  * Shown publicly (footer, contact page, order confirmation), like the other
--    contact settings, so they live in the publicly readable site_settings row.
--  * Only managers can change them (existing site_settings policies).
-- =============================================================================

alter table public.site_settings
  add column tiktok_url   text not null default ''
    check (char_length(tiktok_url) <= 300 and (tiktok_url = '' or tiktok_url ~ '^https://')),
  add column facebook_url text not null default ''
    check (char_length(facebook_url) <= 300 and (facebook_url = '' or facebook_url ~ '^https://')),
  -- Free text shown to customers who choose bank transfer, e.g. account title, bank, IBAN.
  add column bank_details text not null default ''
    check (char_length(bank_details) <= 600);
