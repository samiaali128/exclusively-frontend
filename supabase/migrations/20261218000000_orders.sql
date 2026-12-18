-- =============================================================================
-- Online orders
--  * orders + order_items: customers place an order from the website after a
--    WhatsApp enquiry; managers review and update it in the dashboard.
--  * Visitors never read or write these tables directly. They can only call
--    public.place_order(), which validates the input, takes product names and
--    prices from the catalogue (never from the browser) and applies a simple
--    rate limit.
-- =============================================================================

create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_number    bigint generated always as identity (start with 1001) unique,
  status          text not null default 'new'
                    check (status in ('new', 'confirmed', 'paid', 'dispatched', 'completed', 'cancelled')),
  customer_name   text not null check (char_length(customer_name) between 2 and 100),
  phone           text not null check (phone ~ '^\+?[0-9]{7,15}$'),
  email           text not null default '' check (char_length(email) <= 254),
  city            text not null check (char_length(city) between 2 and 80),
  address         text not null check (char_length(address) between 5 and 500),
  notes           text not null default '' check (char_length(notes) <= 1000),
  payment_method  text not null
                    check (payment_method in ('bank_transfer', 'mobile_wallet', 'cash_on_delivery', 'pay_in_person')),
  currency        text not null check (currency ~ '^[A-Z]{3}$'),
  -- Null when any item is "price on request".
  total           numeric(12, 2) check (total is null or total >= 0),
  manager_notes   text not null default '' check (char_length(manager_notes) <= 2000),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index orders_created_idx on public.orders (created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_phone_created_idx on public.orders (phone, created_at desc);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders (id) on delete cascade,
  -- Kept as a snapshot: the order still reads correctly if the product changes or is deleted.
  product_id    uuid references public.products (id) on delete set null,
  product_name  text not null check (char_length(product_name) between 1 and 150),
  product_slug  text not null check (char_length(product_slug) <= 160),
  unit_price    numeric(12, 2) check (unit_price is null or unit_price >= 0),
  quantity      integer not null check (quantity between 1 and 20),
  sort_order    integer not null default 0
);

create index order_items_order_idx on public.order_items (order_id, sort_order);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "Managers can read orders"
  on public.orders for select
  to authenticated
  using ((select public.is_manager()));

create policy "Managers can update orders"
  on public.orders for update
  to authenticated
  using ((select public.is_manager()))
  with check ((select public.is_manager()));

create policy "Managers can delete orders"
  on public.orders for delete
  to authenticated
  using ((select public.is_manager()));

create policy "Managers can read order items"
  on public.order_items for select
  to authenticated
  using ((select public.is_manager()));

-- (no insert policies: orders are only created through place_order below)

-- -----------------------------------------------------------------------------
-- place_order: the only way to create an order.
-- p_items: [{"product_id": "<uuid>", "quantity": 1}, ...] (1 to 10 entries)
-- Returns the new order number.
-- -----------------------------------------------------------------------------
create or replace function public.place_order(
  p_customer_name  text,
  p_phone          text,
  p_email          text,
  p_city           text,
  p_address        text,
  p_notes          text,
  p_payment_method text,
  p_items          jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone        text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
  v_order_id     uuid;
  v_order_number bigint;
  v_currency     text;
  v_item         jsonb;
  v_product      record;
  v_qty          integer;
  v_total        numeric(12, 2) := 0;
  v_has_unpriced boolean := false;
  v_seen         uuid[] := '{}';
  v_position     integer := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 10 then
    raise exception 'Choose between 1 and 10 pieces.' using errcode = '22023';
  end if;

  -- Simple abuse protection: at most 3 orders per phone number in 10 minutes,
  -- and at most 30 orders site-wide in 10 minutes.
  if (select count(*) from public.orders
       where phone = v_phone and created_at > now() - interval '10 minutes') >= 3
     or (select count(*) from public.orders
       where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Too many orders. Please wait a few minutes and try again.' using errcode = 'P0001';
  end if;

  select currency into v_currency from public.site_settings where id;
  v_currency := coalesce(v_currency, 'GBP');

  insert into public.orders (
    customer_name, phone, email, city, address, notes, payment_method, currency
  ) values (
    btrim(p_customer_name), v_phone, btrim(coalesce(p_email, '')), btrim(p_city),
    btrim(p_address), btrim(coalesce(p_notes, '')), p_payment_method, v_currency
  )
  returning id, order_number into v_order_id, v_order_number;

  for v_item in select * from jsonb_array_elements(p_items) loop
    begin
      v_qty := (v_item ->> 'quantity')::integer;
      select id, name, slug, price into v_product
        from public.products
       where id = (v_item ->> 'product_id')::uuid and is_published;
    exception when invalid_text_representation or numeric_value_out_of_range then
      raise exception 'One of the selected pieces is not valid.' using errcode = '22023';
    end;

    if not found then
      raise exception 'One of the selected pieces is no longer available.' using errcode = '22023';
    end if;
    if v_product.id = any (v_seen) then
      raise exception 'Each piece can only be listed once.' using errcode = '22023';
    end if;
    if v_qty is null or v_qty < 1 or v_qty > 20 then
      raise exception 'Quantity must be between 1 and 20.' using errcode = '22023';
    end if;

    v_seen := v_seen || v_product.id;
    insert into public.order_items (order_id, product_id, product_name, product_slug, unit_price, quantity, sort_order)
    values (v_order_id, v_product.id, v_product.name, v_product.slug, v_product.price, v_qty, v_position);
    v_position := v_position + 1;

    if v_product.price is null then
      v_has_unpriced := true;
    else
      v_total := v_total + v_product.price * v_qty;
    end if;
  end loop;

  update public.orders
     set total = case when v_has_unpriced then null else v_total end
   where id = v_order_id;

  return v_order_number;
end;
$$;

revoke all on function public.place_order(text, text, text, text, text, text, text, jsonb) from public;
grant execute on function public.place_order(text, text, text, text, text, text, text, jsonb) to anon, authenticated;
