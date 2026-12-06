-- WinterWear PK — Supabase PostgreSQL Schema, Admin RBAC & Row-Level Security
-- Execute in Supabase SQL Editor before enabling live production persistence.

create extension if not exists "pgcrypto";

-- 1. Administrator Role Authorization Table (linked to Supabase Auth users)
-- Only service_role / database owner can insert/update admin_users.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "Admins can view own role" on public.admin_users;
create policy "Admins can view own role"
  on public.admin_users for select
  using (auth.uid() = user_id);

-- Trusted helper checking either admin_users membership or server-signed app_metadata.role
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
      and role in ('admin', 'super_admin')
  )
  or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in ('admin', 'super_admin');
$$;

-- 2. Products Table
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null check (category in ('Jackets & Coats', 'Sweaters & Jerseys', 'Accessories', 'Trousers & Waistcoats')),
  description text not null default '',
  price integer not null check (price >= 0),
  sale_price integer check (sale_price is null or sale_price >= 0),
  sizes text[] not null default array['M', 'L', 'XL'],
  colors text[] not null default array['Deep Navy'],
  stock integer not null default 0 check (stock >= 0),
  image_url text not null,
  gallery text[] not null default '{}',
  badge text check (badge in ('New', 'Sale', 'Best Seller') or badge is null),
  is_featured boolean not null default false,
  is_new_arrival boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Store Settings Table (single-row config)
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'WinterWear PK',
  store_phone text not null default '+92 300 4128890',
  store_whatsapp text not null default '923004128890',
  store_email text not null default 'support@winterwear.pk',
  store_address text not null default 'Gulberg III, Lahore, Pakistan',
  shipping_fee integer not null default 250 check (shipping_fee >= 0),
  free_shipping_threshold integer not null default 6000 check (free_shipping_threshold >= 0),
  updated_at timestamptz not null default now()
);

-- 4. Orders Table (Website COD + WhatsApp orders)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_name text not null,
  mobile text not null,
  whatsapp text not null default '',
  city text not null,
  postal_code text default '',
  address text not null,
  notes text default '',
  promo_code text default '',
  discount_amount integer not null default 0,
  subtotal integer not null check (subtotal >= 0),
  shipping_cost integer not null default 0 check (shipping_cost >= 0),
  total integer not null check (total >= 0),
  payment_method text not null default 'Cash on Delivery (COD)',
  cod_status text not null default 'Pending' check (cod_status in ('Pending', 'Collected', 'Waived')),
  status text not null default 'Pending' check (status in ('Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled')),
  channel text not null default 'website' check (channel in ('website', 'whatsapp')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Order Items Table
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  size text not null,
  color text not null,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0)
);

-- 6. Contact Messages Table
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  mobile text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- Indexes for fast storefront & order lookup queries
create index if not exists idx_products_category on public.products (category);
create index if not exists idx_products_featured on public.products (is_featured);
create index if not exists idx_orders_code_mobile on public.orders (order_code, mobile);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_order_items_order_id on public.order_items (order_id);

-- Row Level Security
alter table public.products enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.contact_messages enable row level security;

-- Public Read Policies (catalog & store settings only — no PII exposed)
drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products for select using (true);

drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings"
  on public.store_settings for select using (true);

-- Customer Checkout & Contact Submission Policies
drop policy if exists "Customers can submit orders" on public.orders;
create policy "Customers can submit orders"
  on public.orders for insert
  with check (status = 'Pending' and cod_status = 'Pending');

drop policy if exists "Customers can view orders for tracking" on public.orders;
-- Intentionally removed bulk public SELECT on orders to protect customer PII.
-- Single-order tracking uses track_order_public RPC or server-side /api/orders/track.

drop policy if exists "Customers can insert order items" on public.order_items;
create policy "Customers can insert order items"
  on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.status = 'Pending'
    )
  );

drop policy if exists "Customers can view order items" on public.order_items;
-- Bulk public SELECT removed; admins select via is_admin() and customers track via track_order_public.

drop policy if exists "Customers can submit contact messages" on public.contact_messages;
create policy "Customers can submit contact messages"
  on public.contact_messages for insert with check (true);

-- Authorized Admin Policies (enforces public.is_admin(), never generic authenticated role)
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins read all orders" on public.orders;
create policy "Admins read all orders"
  on public.orders for select
  using (public.is_admin());

drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders"
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins read order items" on public.order_items;
create policy "Admins read order items"
  on public.order_items for select
  using (public.is_admin());

drop policy if exists "Admins update store settings" on public.store_settings;
create policy "Admins update store settings"
  on public.store_settings for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins insert store settings" on public.store_settings;
create policy "Admins insert store settings"
  on public.store_settings for insert
  with check (public.is_admin());

drop policy if exists "Admins read contact messages" on public.contact_messages;
create policy "Admins read contact messages"
  on public.contact_messages for select
  using (public.is_admin());

-- Single-order public lookup RPC (never exposes bulk order list)
create or replace function public.track_order_public(
  p_order_code text,
  p_mobile text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_code text;
  v_clean_mobile text;
  v_order public.orders%rowtype;
  v_items jsonb;
begin
  v_clean_code := upper(regexp_replace(coalesce(p_order_code, ''), '^#', ''));
  v_clean_mobile := regexp_replace(coalesce(p_mobile, ''), '\D', '', 'g');
  if length(v_clean_mobile) >= 12 and left(v_clean_mobile, 2) = '92' then
    v_clean_mobile := substr(v_clean_mobile, 3);
  elsif length(v_clean_mobile) >= 11 and left(v_clean_mobile, 1) = '0' then
    v_clean_mobile := substr(v_clean_mobile, 2);
  end if;

  if v_clean_code = '' then
    return null;
  end if;

  select *
  into v_order
  from public.orders
  where upper(order_code) = v_clean_code
    and (
      v_clean_mobile = ''
      or regexp_replace(mobile, '\D', '', 'g') like '%' || v_clean_mobile
    )
  limit 1;

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'productId', coalesce(product_id::text, ''),
    'productName', product_name,
    'size', size,
    'color', color,
    'quantity', quantity,
    'unitPrice', unit_price
  )), '[]'::jsonb)
  into v_items
  from public.order_items
  where order_id = v_order.id;

  return jsonb_build_object(
    'id', v_order.id,
    'orderCode', v_order.order_code,
    'customerName', v_order.customer_name,
    'mobile', v_order.mobile,
    'whatsapp', v_order.whatsapp,
    'city', v_order.city,
    'postalCode', v_order.postal_code,
    'address', v_order.address,
    'notes', v_order.notes,
    'promoCode', v_order.promo_code,
    'discountAmount', v_order.discount_amount,
    'subtotal', v_order.subtotal,
    'shippingCost', v_order.shipping_cost,
    'total', v_order.total,
    'paymentMethod', v_order.payment_method,
    'codStatus', v_order.cod_status,
    'status', v_order.status,
    'channel', v_order.channel,
    'items', v_items,
    'createdAt', v_order.created_at
  );
end;
$$;

grant execute on function public.track_order_public(text, text) to anon, authenticated;

-- Seed default store settings
insert into public.store_settings (id, store_name, store_phone, store_whatsapp, store_email, store_address, shipping_fee, free_shipping_threshold)
values (1, 'WinterWear PK', '+92 300 4128890', '923004128890', 'support@winterwear.pk', 'Gulberg III, Lahore, Pakistan', 250, 6000)
on conflict (id) do nothing;

-- ==============================================================================
-- HOW TO GRANT ADMIN ACCESS IN SUPABASE (Run after creating user in Supabase Auth)
-- ==============================================================================
-- insert into public.admin_users (user_id, email, role)
-- select id, email, 'super_admin'
-- from auth.users
-- where email = 'your-admin-email@example.com'
-- on conflict (user_id) do update set role = 'super_admin';
