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
