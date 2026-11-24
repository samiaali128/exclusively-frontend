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
