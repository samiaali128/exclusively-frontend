-- =============================================================================
-- Exclusively Taxidermy — initial schema
-- Tables: managers, categories, products, product_images
-- Row Level Security on every table + Storage bucket policies.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- Shared helpers
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Managers (authorization allow-list)
-- A row here grants dashboard access to an existing auth.users account.
-- Rows can only be written with the service role / SQL editor (no RLS write
-- policies exist), so signing up alone never grants access.
-- -----------------------------------------------------------------------------

create table public.managers (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.managers enable row level security;

create policy "Managers can read their own manager row"
  on public.managers for select
  to authenticated
  using (user_id = (select auth.uid()));

-- SECURITY DEFINER so policies can check membership without recursive RLS.
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.managers m where m.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_manager() from public;
grant execute on function public.is_manager() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Categories
-- -----------------------------------------------------------------------------

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  slug        text not null unique
                check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  description text check (description is null or char_length(description) <= 1000),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;

create policy "Categories are publicly readable"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "Managers can insert categories"
  on public.categories for insert
  to authenticated
  with check ((select public.is_manager()));

create policy "Managers can update categories"
  on public.categories for update
  to authenticated
  using ((select public.is_manager()))
  with check ((select public.is_manager()));

create policy "Managers can delete categories"
  on public.categories for delete
  to authenticated
  using ((select public.is_manager()));

-- -----------------------------------------------------------------------------
-- Products
-- -----------------------------------------------------------------------------

create table public.products (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (char_length(name) between 1 and 150),
  slug              text not null unique
                      check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 160),
  short_description text not null default ''
                      check (char_length(short_description) <= 300),
  description       text not null default ''
                      check (char_length(description) <= 10000),
  category_id       uuid references public.categories (id) on delete set null,
  price             numeric(12, 2) check (price is null or price >= 0),
  is_featured       boolean not null default false,
  is_published      boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index products_category_id_idx on public.products (category_id);
create index products_published_created_idx on public.products (is_published, created_at desc);
create index products_featured_idx on public.products (is_featured) where is_published;

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

create policy "Published products are publicly readable"
  on public.products for select
  to anon, authenticated
  using (is_published or (select public.is_manager()));

create policy "Managers can insert products"
  on public.products for insert
  to authenticated
  with check ((select public.is_manager()));

create policy "Managers can update products"
  on public.products for update
  to authenticated
  using ((select public.is_manager()))
  with check ((select public.is_manager()));

create policy "Managers can delete products"
  on public.products for delete
  to authenticated
  using ((select public.is_manager()));

-- -----------------------------------------------------------------------------
-- Product images
-- -----------------------------------------------------------------------------

create table public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products (id) on delete cascade,
  storage_path text not null unique check (char_length(storage_path) <= 300),
  alt_text     text not null default '' check (char_length(alt_text) <= 200),
  sort_order   integer not null default 0,
  is_primary   boolean not null default false,
  created_at   timestamptz not null default now()
);

create index product_images_product_idx on public.product_images (product_id, sort_order);
-- At most one primary image per product.
create unique index product_images_one_primary_idx
  on public.product_images (product_id) where is_primary;

alter table public.product_images enable row level security;

create policy "Images of published products are publicly readable"
  on public.product_images for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_published
    )
    or (select public.is_manager())
  );

create policy "Managers can insert product images"
  on public.product_images for insert
  to authenticated
  with check ((select public.is_manager()));

create policy "Managers can update product images"
  on public.product_images for update
  to authenticated
  using ((select public.is_manager()))
  with check ((select public.is_manager()));

create policy "Managers can delete product images"
  on public.product_images for delete
  to authenticated
  using ((select public.is_manager()));

-- Atomically switch the primary image of a product (runs with caller's RLS).
create or replace function public.set_primary_product_image(p_image_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_product_id uuid;
begin
  if not public.is_manager() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select product_id into v_product_id
  from public.product_images where id = p_image_id;

  if v_product_id is null then
    raise exception 'image not found' using errcode = 'P0002';
  end if;

  update public.product_images
     set is_primary = false
   where product_id = v_product_id and is_primary and id <> p_image_id;

  update public.product_images
     set is_primary = true
   where id = p_image_id;

  update public.products set updated_at = now() where id = v_product_id;
end;
$$;

-- Persist a new image order. p_image_ids must contain exactly the product's images.
create or replace function public.reorder_product_images(p_product_id uuid, p_image_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.is_manager() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select count(*) into v_count from public.product_images where product_id = p_product_id;

  if v_count <> coalesce(array_length(p_image_ids, 1), 0)
     or v_count <> (
       select count(*) from public.product_images
       where product_id = p_product_id and id = any (p_image_ids)
     ) then
    raise exception 'image list does not match product images' using errcode = '22023';
  end if;

  update public.product_images pi
     set sort_order = o.ordinality - 1
    from unnest(p_image_ids) with ordinality as o (id, ordinality)
   where pi.id = o.id and pi.product_id = p_product_id;

  update public.products set updated_at = now() where id = p_product_id;
end;
$$;

revoke all on function public.set_primary_product_image(uuid) from public, anon;
revoke all on function public.reorder_product_images(uuid, uuid[]) from public, anon;
grant execute on function public.set_primary_product_image(uuid) to authenticated;
grant execute on function public.reorder_product_images(uuid, uuid[]) to authenticated;

-- -----------------------------------------------------------------------------
-- Storage: product-images bucket
-- Public read (served via CDN URLs); only managers may write/delete.
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Files in a public bucket are served through public URLs without any policy.
-- Listing/querying objects through the API is restricted to managers.
create policy "Managers can list product images"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'product-images' and (select public.is_manager()));

create policy "Managers can upload product images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and (select public.is_manager())
  );

create policy "Managers can update product images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and (select public.is_manager()))
  with check (bucket_id = 'product-images' and (select public.is_manager()));

create policy "Managers can delete product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and (select public.is_manager()));

-- ===== next migration =====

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

-- ===== 20261126000000_gallery_images.sql =====
-- =============================================================================
-- Gallery images: photos the manager uploads for the public masonry gallery
-- (independent of products). Stored on Cloudinary, referenced by public_id.
-- =============================================================================

create table public.gallery_images (
  id          uuid primary key default gen_random_uuid(),
  public_id   text not null unique check (char_length(public_id) <= 300),
  width       integer check (width  is null or width  > 0),
  height      integer check (height is null or height > 0),
  format      text    check (format is null or char_length(format) <= 10),
  bytes       integer check (bytes  is null or bytes  >= 0),
  -- Caption shown on hover / in the lightbox; also used as the alt text.
  title       text not null default '' check (char_length(title) <= 120),
  -- Filter label on the gallery page (e.g. "Mounts", "Workshop"). Empty = "Gallery".
  label       text not null default '' check (char_length(label) <= 40),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create index gallery_images_sort_idx on public.gallery_images (sort_order, created_at);

alter table public.gallery_images enable row level security;

create policy "Gallery images are publicly readable"
  on public.gallery_images for select
  to anon, authenticated
  using (true);

create policy "Managers can insert gallery images"
  on public.gallery_images for insert
  to authenticated
  with check ((select public.is_manager()));

create policy "Managers can update gallery images"
  on public.gallery_images for update
  to authenticated
  using ((select public.is_manager()))
  with check ((select public.is_manager()));

create policy "Managers can delete gallery images"
  on public.gallery_images for delete
  to authenticated
  using ((select public.is_manager()));

-- Persist a new gallery order. p_image_ids must contain exactly the gallery's images.
create or replace function public.reorder_gallery_images(p_image_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.is_manager() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select count(*) into v_count from public.gallery_images;

  if v_count <> coalesce(array_length(p_image_ids, 1), 0)
     or v_count <> (select count(*) from public.gallery_images where id = any (p_image_ids)) then
    raise exception 'image list does not match gallery images' using errcode = '22023';
  end if;

  update public.gallery_images gi
     set sort_order = o.ordinality - 1
    from unnest(p_image_ids) with ordinality as o (id, ordinality)
   where gi.id = o.id;
end;
$$;

revoke all on function public.reorder_gallery_images(uuid[]) from public, anon;
grant execute on function public.reorder_gallery_images(uuid[]) to authenticated;
