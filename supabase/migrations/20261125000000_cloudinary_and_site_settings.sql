-- =============================================================================
-- Cloudinary images + manager-editable site settings
--  * product_images now reference Cloudinary assets by public_id
--  * categories gain an optional Cloudinary cover image
--  * site_settings: a single row holding contact details, currency, hours, ...
--  * the Supabase Storage bucket policies from the initial schema are removed
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Product images: Cloudinary public_id instead of a Supabase Storage path
-- -----------------------------------------------------------------------------

alter table public.product_images rename column storage_path to public_id;
alter table public.product_images rename constraint product_images_storage_path_key to product_images_public_id_key;

alter table public.product_images
  add column width  integer check (width  is null or width  > 0),
  add column height integer check (height is null or height > 0),
  add column format text    check (format is null or char_length(format) <= 10),
  add column bytes  integer check (bytes  is null or bytes  >= 0);

-- -----------------------------------------------------------------------------
-- Category cover image (Cloudinary public_id)
-- -----------------------------------------------------------------------------

alter table public.categories
  add column cover_public_id text check (cover_public_id is null or char_length(cover_public_id) <= 300);

-- -----------------------------------------------------------------------------
-- Site settings (single row, readable by everyone, writable by managers)
-- -----------------------------------------------------------------------------

create table public.site_settings (
  id               boolean primary key default true check (id),
  site_name        text not null default 'Exclusively Taxidermy'
                     check (char_length(site_name) between 1 and 80),
  tagline          text not null default 'Museum-quality taxidermy, ethically sourced'
                     check (char_length(tagline) <= 120),
  description      text not null default 'A curated collection of ethically sourced, museum-quality taxidermy, skulls and natural-history curiosities. Enquire about any piece directly on WhatsApp.'
                     check (char_length(description) <= 320),
  -- International format, digits only (e.g. 441234567890). Empty hides WhatsApp buttons.
  whatsapp_number  text not null default '' check (whatsapp_number ~ '^[0-9]{0,15}$'),
  contact_email    text not null default '' check (char_length(contact_email) <= 254),
  contact_phone    text not null default '' check (char_length(contact_phone) <= 40),
  contact_address  text not null default '' check (char_length(contact_address) <= 200),
  instagram_url    text not null default ''
                     check (char_length(instagram_url) <= 300 and (instagram_url = '' or instagram_url ~ '^https://')),
  currency         text not null default 'GBP' check (currency ~ '^[A-Z]{3}$'),
  locale           text not null default 'en-GB' check (locale ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$' and char_length(locale) <= 20),
  business_hours   jsonb not null default '[{"days":"Mon – Fri","hours":"09:00 – 18:00"},{"days":"Saturday","hours":"10:00 – 16:00"},{"days":"Sunday","hours":"Closed"}]'::jsonb
                     check (jsonb_typeof(business_hours) = 'array' and jsonb_array_length(business_hours) <= 10),
  updated_at       timestamptz not null default now()
);

create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

insert into public.site_settings (id) values (true) on conflict (id) do nothing;

alter table public.site_settings enable row level security;

create policy "Site settings are publicly readable"
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy "Managers can insert site settings"
  on public.site_settings for insert
  to authenticated
  with check ((select public.is_manager()));

create policy "Managers can update site settings"
  on public.site_settings for update
  to authenticated
  using ((select public.is_manager()))
  with check ((select public.is_manager()));

-- (no delete policy: the single row can never be removed through the API)

-- -----------------------------------------------------------------------------
-- Supabase Storage is no longer used for product images
-- (the empty bucket itself can be deleted from the Supabase dashboard if desired)
-- -----------------------------------------------------------------------------

drop policy if exists "Managers can list product images"   on storage.objects;
drop policy if exists "Managers can upload product images" on storage.objects;
drop policy if exists "Managers can update product images" on storage.objects;
drop policy if exists "Managers can delete product images" on storage.objects;
