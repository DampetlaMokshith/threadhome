-- ThreadHome Production Supabase Schema, RLS Policies & Performance Indexes
-- Idempotent migration script: safe to run in Supabase SQL Editor on existing projects.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. public.users
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists users_email_lower_idx
  on public.users (lower(email));

alter table public.users enable row level security;

drop policy if exists users_select_own on public.users;
create policy users_select_own on public.users
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists users_update_own on public.users;
create policy users_update_own on public.users
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------------------------------------------------------------------------
-- 2. public.cart_items
-- ---------------------------------------------------------------------------
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  product_id text not null,
  variant_id text not null default '',
  title text not null,
  price numeric(12, 2) not null default 0,
  compare_at_price numeric(12, 2),
  quantity integer not null default 1 check (quantity >= 1 and quantity <= 99),
  image text not null default '',
  brand text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists cart_items_user_product_variant_uidx
  on public.cart_items (user_id, product_id, variant_id);

create index if not exists cart_items_user_created_idx
  on public.cart_items (user_id, created_at desc);

alter table public.cart_items enable row level security;

drop policy if exists cart_items_select_own on public.cart_items;
create policy cart_items_select_own on public.cart_items
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists cart_items_insert_own on public.cart_items;
create policy cart_items_insert_own on public.cart_items
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists cart_items_update_own on public.cart_items;
create policy cart_items_update_own on public.cart_items
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists cart_items_delete_own on public.cart_items;
create policy cart_items_delete_own on public.cart_items
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 3. public.wishlist_items
-- ---------------------------------------------------------------------------
create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  product_id text not null,
  product_handle text not null default '',
  title text not null,
  price numeric(12, 2) not null default 0,
  image text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists wishlist_items_user_product_uidx
  on public.wishlist_items (user_id, product_id);

create index if not exists wishlist_items_user_created_idx
  on public.wishlist_items (user_id, created_at desc);

alter table public.wishlist_items enable row level security;

drop policy if exists wishlist_items_select_own on public.wishlist_items;
create policy wishlist_items_select_own on public.wishlist_items
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists wishlist_items_insert_own on public.wishlist_items;
create policy wishlist_items_insert_own on public.wishlist_items
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists wishlist_items_delete_own on public.wishlist_items;
create policy wishlist_items_delete_own on public.wishlist_items
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 4. public.orders
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  shopify_order_id text not null,
  order_number text not null,
  customer_email text not null,
  customer_name text not null,
  customer_phone text,
  total_amount numeric(12, 2) not null default 0,
  subtotal_amount numeric(12, 2) not null default 0,
  tax_amount numeric(12, 2) not null default 0,
  shipping_amount numeric(12, 2) not null default 0,
  discount_amount numeric(12, 2) not null default 0,
  currency text not null default 'INR',
  financial_status text not null default 'pending',
  fulfillment_status text not null default 'unfulfilled',
  status text not null default 'pending',
  payment_status text not null default 'pending',
  shipping_address jsonb,
  billing_address jsonb,
  line_items jsonb not null default '[]'::jsonb,
  note text,
  tags text,
  order_date timestamptz not null default now(),
  processed_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  shopify_created_at timestamptz,
  shopify_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists orders_shopify_order_id_uidx
  on public.orders (shopify_order_id);

create index if not exists orders_user_order_date_idx
  on public.orders (user_id, order_date desc);

alter table public.orders enable row level security;

drop policy if exists orders_select_own on public.orders;
create policy orders_select_own on public.orders
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 5. public.order_items
-- ---------------------------------------------------------------------------
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id text not null default '',
  variant_id text not null default '',
  product_title text not null,
  variant_title text,
  quantity integer not null default 1 check (quantity >= 1),
  price numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  sku text,
  image_url text,
  vendor text,
  product_type text,
  fulfillment_status text,
  properties jsonb not null default '[]'::jsonb
);

create index if not exists order_items_order_id_idx
  on public.order_items (order_id);

alter table public.order_items enable row level security;

drop policy if exists order_items_select_own on public.order_items;
create policy order_items_select_own on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and o.user_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- 6. public.contact_submissions
-- Inserts are performed exclusively server-side via /api/contact and
-- /api/newsletter/subscribe (service_role) with rate limiting & validation.
-- ---------------------------------------------------------------------------
create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  email text not null,
  help_category text not null,
  message text not null,
  notes text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create index if not exists contact_submissions_email_created_idx
  on public.contact_submissions (lower(email), created_at desc);

alter table public.contact_submissions enable row level security;

drop policy if exists contact_submissions_insert_anon on public.contact_submissions;
drop policy if exists contact_submissions_insert_authenticated on public.contact_submissions;

drop policy if exists contact_submissions_select_own on public.contact_submissions;
create policy contact_submissions_select_own on public.contact_submissions
  for select
  to authenticated
  using (
    lower(email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    and coalesce(notes, '') <> 'newsletter_subscription'
  );
