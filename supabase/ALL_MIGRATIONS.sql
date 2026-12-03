-- >>> 001_initial_schema.sql
-- ============================================================================
-- Multi-Tenant SaaS E-Commerce Storefront & Admin Platform
-- Initial Schema, Strict Tenant RLS Policies, Indexes & Pre-Seeded Demo Store
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Tenants (Brand Stores & SaaS Subscription State)
-- ----------------------------------------------------------------------------
create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tagline text not null default '',
  logo_url text,
  theme_color text not null default '#0f172a',
  accent_color text not null default '#2563eb',
  currency text not null default 'PKR',
  support_email text not null default '',
  support_phone text not null default '',
  address text not null default '',
  subscription_plan text not null default 'Starter' check (subscription_plan in ('Starter', 'Growth', 'Pro')),
  subscription_status text not null default 'trial' check (subscription_status in ('active', 'trial', 'expired')),
  subscription_expires_at timestamptz not null default (now() + interval '30 days'),
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tenants_slug on public.tenants(slug);

-- ----------------------------------------------------------------------------
-- 2. Profiles (Tenant-Scoped Store Owners & Staff linked to auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  role text not null default 'owner' check (role in ('owner', 'manager', 'staff')),
  created_at timestamptz not null default now()
);

create index if not exists idx_profiles_tenant_id on public.profiles(tenant_id);

-- Helper: resolves authenticated user's tenant_id via JWT claim or profile row
create or replace function public.current_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    nullif(auth.jwt() -> 'app_metadata' ->> 'tenant_id', '')::uuid,
    (select p.tenant_id from public.profiles p where p.id = auth.uid() limit 1)
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. CMS Pages (Dynamic No-Code Page Builder Blocks)
-- ----------------------------------------------------------------------------
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  slug text not null,
  title text not null,
  is_published boolean not null default true,
  seo_title text,
  seo_description text,
  blocks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, slug)
);

create index if not exists idx_pages_tenant_slug on public.pages(tenant_id, slug);

-- ----------------------------------------------------------------------------
-- 4. Products (With Variants JSONB, Cost Price, Stock & SEO Slugs)
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  title text not null,
  slug text not null,
  sku text not null,
  category text not null default 'General',
  description text not null default '',
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2),
  cost_price numeric(12,2) not null default 0 check (cost_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text not null default '/images/cosmetics-collection.jpg',
  variants jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, slug)
);

create index if not exists idx_products_tenant_id on public.products(tenant_id);
create index if not exists idx_products_tenant_slug on public.products(tenant_id, slug);
create index if not exists idx_products_tenant_category on public.products(tenant_id, category);

-- ----------------------------------------------------------------------------
-- 5. Orders & Order Items (Status Pipeline + COGS Tracking)
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  order_number text not null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address text not null,
  city text not null default '',
  postal_code text not null default '',
  payment_method text not null default 'cod' check (payment_method in ('cod', 'card', 'bank')),
  status text not null default 'Pending' check (status in ('Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled')),
  subtotal numeric(12,2) not null default 0,
  shipping_fee numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null default 0,
  total_cost numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, order_number)
);

create index if not exists idx_orders_tenant_id on public.orders(tenant_id);
create index if not exists idx_orders_tenant_status on public.orders(tenant_id, status);
create index if not exists idx_orders_created_at on public.orders(tenant_id, created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_title text not null,
  sku text not null default '',
  variant_name text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  unit_cost numeric(12,2) not null default 0 check (unit_cost >= 0),
  line_total numeric(12,2) not null check (line_total >= 0),
  image_url text
);

create index if not exists idx_order_items_tenant_order on public.order_items(tenant_id, order_id);

-- ----------------------------------------------------------------------------
-- 6. Ad Spends (ROI Analytics Engine)
-- ----------------------------------------------------------------------------
create table if not exists public.ad_spends (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  spend_date date not null default current_date,
  channel text not null default 'Meta Ads',
  campaign_name text not null,
  amount numeric(12,2) not null check (amount >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_ad_spends_tenant_date on public.ad_spends(tenant_id, spend_date desc);

-- ============================================================================
-- Atomic Stock Deduction RPC for Storefront Checkout
-- ============================================================================
create or replace function public.deduct_product_stock(
  p_tenant_id uuid,
  p_product_id uuid,
  p_qty integer,
  p_variant_id text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_variants jsonb;
  v_updated jsonb := '[]'::jsonb;
  v_elem jsonb;
begin
  update public.products
  set stock = greatest(0, stock - p_qty),
      updated_at = now()
  where id = p_product_id and tenant_id = p_tenant_id;

  if p_variant_id is not null then
    select variants into v_variants
    from public.products
    where id = p_product_id and tenant_id = p_tenant_id;

    if v_variants is not null and jsonb_typeof(v_variants) = 'array' then
      for v_elem in select * from jsonb_array_elements(v_variants) loop
        if v_elem ->> 'id' = p_variant_id then
          v_elem := jsonb_set(
            v_elem,
            '{stock}',
            to_jsonb(greatest(0, coalesce((v_elem ->> 'stock')::int, 0) - p_qty))
          );
        end if;
        v_updated := v_updated || jsonb_build_array(v_elem);
      end loop;
      update public.products
      set variants = v_updated
      where id = p_product_id and tenant_id = p_tenant_id;
    end if;
  end if;
end;
$$;

-- ============================================================================
-- Enable & Force Strict Row-Level Security (RLS) on Every Table
-- ============================================================================
alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.pages enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.ad_spends enable row level security;

-- Tenants: public storefront read by slug; tenant owners can update their own tenant
drop policy if exists "tenants_public_read" on public.tenants;
create policy "tenants_public_read"
  on public.tenants for select
  using (true);

drop policy if exists "tenants_owner_update" on public.tenants;
create policy "tenants_owner_update"
  on public.tenants for update
  using (id = public.current_tenant_id())
  with check (id = public.current_tenant_id());

-- Profiles: strictly isolated by tenant_id
drop policy if exists "profiles_tenant_isolation" on public.profiles;
create policy "profiles_tenant_isolation"
  on public.profiles for all
  using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

-- Pages: public read for published pages on active storefronts; full CRUD for tenant owner
drop policy if exists "pages_public_read" on public.pages;
create policy "pages_public_read"
  on public.pages for select
  using (is_published = true or tenant_id = public.current_tenant_id());

drop policy if exists "pages_tenant_write" on public.pages;
create policy "pages_tenant_write"
  on public.pages for all
  using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

-- Products: public read for active products; full CRUD for tenant owner
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read"
  on public.products for select
  using (is_active = true or tenant_id = public.current_tenant_id());

drop policy if exists "products_tenant_write" on public.products;
create policy "products_tenant_write"
  on public.products for all
  using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

-- Orders & Order Items: checkout insert allowed for matching tenant, read/update isolated to tenant
drop policy if exists "orders_tenant_all" on public.orders;
create policy "orders_tenant_all"
  on public.orders for all
  using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

drop policy if exists "orders_public_insert" on public.orders;
create policy "orders_public_insert"
  on public.orders for insert
  with check (exists (select 1 from public.tenants t where t.id = tenant_id and t.subscription_status <> 'expired'));

drop policy if exists "order_items_tenant_all" on public.order_items;
create policy "order_items_tenant_all"
  on public.order_items for all
  using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

drop policy if exists "order_items_public_insert" on public.order_items;
create policy "order_items_public_insert"
  on public.order_items for insert
  with check (exists (select 1 from public.orders o where o.id = order_id and o.tenant_id = tenant_id));

-- Ad Spends: strictly tenant isolated
drop policy if exists "ad_spends_tenant_all" on public.ad_spends;
create policy "ad_spends_tenant_all"
  on public.ad_spends for all
  using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

-- ============================================================================
-- Pre-Seeded Demo Store (/store/demo)
-- ============================================================================
insert into public.tenants (
  id, slug, name, tagline, logo_url, theme_color, accent_color, currency,
  support_email, support_phone, address,
  subscription_plan, subscription_status, subscription_expires_at,
  seo_title, seo_description
) values (
  '11111111-1111-4111-8111-111111111111',
  'demo',
  'CodEnd E-Commerce',
  'Clinical Skincare, Velvet Cosmetics & Modern Grooming',
  '/codend-logo.svg',
  '#0f172a',
  '#2563eb',
  'PKR',
  'support@codendecommerce.local',
  '+92 316 0047363',
  'Main Commercial Zone, Gulberg III, Lahore',
  'Growth',
  'active',
  now() + interval '30 days',
  'CodEnd E-Commerce | Skincare, Cosmetics & Grooming Store',
  'Shop dermatologist-tested botanical serums, satin lipsticks, and grooming essentials with fast tracked delivery.'
)
on conflict (slug) do nothing;

-- Seed Demo Pages (Home, About, Contact)
insert into public.pages (tenant_id, slug, title, is_published, seo_title, seo_description, blocks)
values
(
  '11111111-1111-4111-8111-111111111111',
  'home',
  'Home',
  true,
  'CodEnd E-Commerce | Botanical Skincare & Beauty Store',
  'High-performance botanical formulations for everyday skincare and grooming.',
  '[
    {
      "id": "blk_hero_1",
      "type": "hero_banner",
      "data": {
        "badge": "Botanical Lab Formulations",
        "headline": "High-Performance Skincare & Modern Grooming",
        "subheadline": "Clean, dermatologist-tested actives crafted for radiant skin, effortless color, and daily confidence.",
        "ctaLabel": "Shop Collection",
        "ctaHref": "#catalog",
        "imageUrl": "/images/cosmetics-collection.jpg"
      }
    },
    {
      "id": "blk_highlights_1",
      "type": "feature_highlights",
      "data": {
        "title": "Why Customers Choose Us",
        "items": [
          { "title": "Lab-Tested Actives", "description": "Formulated with Niacinamide, Hyaluronic Acid, and cold-pressed botanicals." },
          { "title": "Same-Day Dispatch", "description": "Orders confirmed before 3 PM ship out the same business day." },
          { "title": "Cash on Delivery", "description": "Pay conveniently at your doorstep across major cities." }
        ]
      }
    },
    {
      "id": "blk_grid_1",
      "type": "product_grid",
      "data": {
        "title": "Featured Collection",
        "subtitle": "Best-selling essentials with real-time stock tracking",
        "limit": 8,
        "onlyFeatured": false
      }
    },
    {
      "id": "blk_faq_1",
      "type": "faq",
      "data": {
        "title": "Frequently Asked Questions",
        "items": [
          { "question": "Are all products dermatologist tested?", "answer": "Yes. Every formulation undergoes stability and sensitivity screening prior to release." },
          { "question": "How long does delivery take?", "answer": "Standard courier delivery takes 2â€“4 business days nationwide." },
          { "question": "Can I pay Cash on Delivery?", "answer": "Yes, Cash on Delivery (COD) and bank transfer are both supported at checkout." }
        ]
      }
    }
  ]'::jsonb
),
(
  '11111111-1111-4111-8111-111111111111',
  'about',
  'About Us',
  true,
  'About CodEnd E-Commerce | Clean Formulation Standard',
  'Learn about our clean botanical active sourcing and dermatological safety standards.',
  '[
    {
      "id": "blk_about_hero",
      "type": "hero_banner",
      "data": {
        "badge": "Our Story",
        "headline": "Formulated in Labs, Delivered with Precision",
        "subheadline": "We pair clinical concentrations of proven actives with clean, cruelty-free botanical bases.",
        "ctaLabel": "Browse Products",
        "ctaHref": "/store/demo",
        "imageUrl": "/images/blog-glass-skin.jpg"
      }
    },
    {
      "id": "blk_about_text",
      "type": "rich_text",
      "data": {
        "title": "Our Clean Formulation Promise",
        "body": "Every batch is produced in small controlled runs to preserve active potency. We exclude harsh sulfates, parabens, and unnecessary synthetic fillers so every skin type receives gentle, measurable results."
      }
    }
  ]'::jsonb
),
(
  '11111111-1111-4111-8111-111111111111',
  'contact',
  'Contact Us',
  true,
  'Contact CodEnd E-Commerce | Customer Support',
  'Reach our customer support team for order tracking, wholesale inquiries, and skincare guidance.',
  '[
    {
      "id": "blk_contact_text",
      "type": "rich_text",
      "data": {
        "title": "Get in Touch",
        "body": "Our skincare specialists and fulfillment support desk operate Monday to Saturday, 9:00 AM â€“ 7:00 PM PKT. Reach us at support@codendecommerce.local or call +92 316 0047363 for order updates and product consultations."
      }
    },
    {
      "id": "blk_contact_faq",
      "type": "faq",
      "data": {
        "title": "Order & Return Support",
        "items": [
          { "question": "How do I modify an order?", "answer": "Contact our support line within 2 hours of placing your order with your order number." },
          { "question": "What is your return policy?", "answer": "Unopened products in original packaging can be exchanged within 7 days of delivery." }
        ]
      }
    }
  ]'::jsonb
)
on conflict (tenant_id, slug) do nothing;

-- Seed Demo Products (with variants, selling price, cost price, stock & local images)
insert into public.products (
  id, tenant_id, title, slug, sku, category, description, price, compare_at_price, cost_price, stock, image_url, variants, is_active, is_featured, seo_title, seo_description
) values
(
  '22222222-2222-4222-8222-222222222201',
  '11111111-1111-4111-8111-111111111111',
  'Radiance Elixir 10% Niacinamide Serum',
  'radiance-elixir-niacinamide-serum',
  'MZ-SKN-201',
  'Skincare',
  'Concentrated 10% Niacinamide & triple-weight Hyaluronic Acid serum that refines pores and strengthens the skin barrier.',
  3400, 3900, 1450, 28,
  '/images/cat-skincare-serum.jpg',
  '[{"id":"v1","name":"30ml Bottle","sku":"MZ-SKN-201-30","stock":18,"priceDelta":0},{"id":"v2","name":"50ml Value Size","sku":"MZ-SKN-201-50","stock":10,"priceDelta":1100}]'::jsonb,
  true, true,
  'Radiance Elixir 10% Niacinamide Serum | CodEnd E-Commerce',
  'Pore-refining 10% Niacinamide and Hyaluronic Acid serum for glass-skin hydration.'
),
(
  '22222222-2222-4222-8222-222222222202',
  '11111111-1111-4111-8111-111111111111',
  'Velvet Rose Satin Matte Lipstick',
  'velvet-rose-satin-matte-lipstick',
  'MZ-LIP-101',
  'Makeup',
  'Weightless richly pigmented satin matte lipstick infused with Rosehip oil and Vitamin E.',
  1850, 2250, 780, 42,
  '/images/cat-lips-tint.jpg',
  '[{"id":"v3","name":"01 Rose Petal","sku":"MZ-LIP-101-01","stock":16,"priceDelta":0},{"id":"v4","name":"02 Royal Crimson","sku":"MZ-LIP-101-02","stock":14,"priceDelta":0},{"id":"v5","name":"03 Mocha Charm","sku":"MZ-LIP-101-03","stock":12,"priceDelta":0}]'::jsonb,
  true, true,
  'Velvet Rose Satin Matte Lipstick | CodEnd E-Commerce',
  'Creamy long-wearing satin lipstick with Rosehip oil and Vitamin E.'
),
(
  '22222222-2222-4222-8222-222222222203',
  '11111111-1111-4111-8111-111111111111',
  'Alpha Fuel Charcoal & Caffeine Cleanser',
  'alpha-fuel-charcoal-caffeine-cleanser',
  'MZ-MEN-101',
  'Grooming',
  'Deep pore cleansing facial wash with Activated Bamboo Charcoal, Caffeine, and Tea Tree oil for oil control.',
  1950, 2400, 820, 35,
  '/images/prod-mens-cleanser.jpg',
  '[{"id":"v6","name":"150ml Tube","sku":"MZ-MEN-101-150","stock":22,"priceDelta":0},{"id":"v7","name":"250ml Pump","sku":"MZ-MEN-101-250","stock":13,"priceDelta":650}]'::jsonb,
  true, true,
  'Alpha Fuel Charcoal & Caffeine Cleanser | Men''s Grooming',
  'Activated charcoal and caffeine face wash engineered for daily oil control.'
),
(
  '22222222-2222-4222-8222-222222222204',
  '11111111-1111-4111-8111-111111111111',
  'Amber Oud & Vanilla Blossom EDP',
  'amber-oud-vanilla-blossom-edp',
  'MZ-FRG-501',
  'Fragrance',
  'Artisanal unisex Eau de Parfum blending Cambodian Oud, warm Amber, Madagascar Vanilla, and Atlas Cedarwood.',
  6500, 7500, 2750, 14,
  '/images/cat-luxury-fragrance.jpg',
  '[{"id":"v8","name":"50ml Spray","sku":"MZ-FRG-501-50","stock":9,"priceDelta":0},{"id":"v9","name":"100ml Luxury","sku":"MZ-FRG-501-100","stock":5,"priceDelta":3200}]'::jsonb,
  true, true,
  'Amber Oud & Vanilla Blossom EDP | Luxury Fragrance',
  'Long-lasting extrait strength Amber Oud and Vanilla Eau de Parfum.'
),
(
  '22222222-2222-4222-8222-222222222205',
  '11111111-1111-4111-8111-111111111111',
  'Hydra-Surge Botanical Night Cream',
  'hydra-surge-botanical-night-cream',
  'MZ-SKN-202',
  'Skincare',
  'Ceramide NP, Squalane, and Bakuchiol overnight recovery cream for deep barrier repair.',
  3800, 4400, 1650, 22,
  '/images/prod-night-cream.jpg',
  '[{"id":"v10","name":"50g Jar","sku":"MZ-SKN-202-50","stock":22,"priceDelta":0}]'::jsonb,
  true, true,
  'Hydra-Surge Botanical Night Cream | CodEnd E-Commerce',
  'Ceramide and Bakuchiol night cream for supple barrier repair.'
),
(
  '22222222-2222-4222-8222-222222222206',
  '11111111-1111-4111-8111-111111111111',
  'Beard Growth & Post-Shave Serum',
  'beard-growth-post-shave-serum',
  'MZ-MEN-102',
  'Grooming',
  'Rosemary, Argan, and Atlas Cedarwood oil to soften beard texture and calm post-shave irritation.',
  2800, 3300, 1180, 25,
  '/images/cat-mens-grooming.jpg',
  '[{"id":"v11","name":"50ml Dropper","sku":"MZ-MEN-102-50","stock":25,"priceDelta":0}]'::jsonb,
  true, false,
  'Beard Growth & Post-Shave Serum | CodEnd E-Commerce',
  'Lightweight Rosemary & Argan beard growth and post-shave serum.'
),
(
  '22222222-2222-4222-8222-222222222207',
  '11111111-1111-4111-8111-111111111111',
  'Glass Gloss Peptide Lip Oil Tint',
  'glass-gloss-peptide-lip-oil',
  'MZ-LIP-102',
  'Makeup',
  'Mirror-shine nourishing lip oil infused with Collagen Peptides and Jojoba.',
  1450, 1750, 580, 48,
  '/images/prod-lip-gloss.jpg',
  '[{"id":"v12","name":"Clear Crystal","sku":"MZ-LIP-102-CL","stock":24,"priceDelta":0},{"id":"v13","name":"Cherry Glaze","sku":"MZ-LIP-102-CH","stock":24,"priceDelta":0}]'::jsonb,
  true, false,
  'Glass Gloss Peptide Lip Oil Tint | CodEnd E-Commerce',
  'Non-sticky high-shine peptide lip oil tint.'
),
(
  '22222222-2222-4222-8222-222222222208',
  '11111111-1111-4111-8111-111111111111',
  'Luminous Silk Foundation SPF 25',
  'luminous-silk-foundation-spf25',
  'MZ-MKP-301',
  'Makeup',
  'Buildable medium-coverage silk foundation with mineral SPF 25 protection.',
  4200, 4800, 1950, 19,
  '/images/cat-makeup-foundation.jpg',
  '[{"id":"v14","name":"110 Fair Warm","sku":"MZ-MKP-301-110","stock":6,"priceDelta":0},{"id":"v15","name":"220 Medium Neutral","sku":"MZ-MKP-301-220","stock":8,"priceDelta":0},{"id":"v16","name":"330 Deep Bronze","sku":"MZ-MKP-301-330","stock":5,"priceDelta":0}]'::jsonb,
  true, true,
  'Luminous Silk Foundation SPF 25 | CodEnd E-Commerce',
  'Weightless silk finish hydrating liquid foundation.'
)
on conflict (tenant_id, slug) do nothing;

-- Seed Demo Orders & Ad Spends for ROI Dashboard
insert into public.orders (
  id, tenant_id, order_number, customer_name, customer_email, customer_phone,
  shipping_address, city, postal_code, payment_method, status, subtotal, shipping_fee, total_amount, total_cost, created_at
) values
(
  '33333333-3333-4333-8333-333333333301',
  '11111111-1111-4111-8111-111111111111',
  'ORD-2026-1001',
  'Ayesha Khan',
  'ayesha.khan@example.com',
  '+92 300 1234567',
  'House 42, Street 8, F-7/2',
  'Islamabad',
  '44000',
  'cod',
  'Delivered',
  5250, 0, 5250, 2230,
  now() - interval '5 days'
),
(
  '33333333-3333-4333-8333-333333333302',
  '11111111-1111-4111-8111-111111111111',
  'ORD-2026-1002',
  'Hassan Raza',
  'hassan.raza@example.com',
  '+92 321 9876543',
  'Apt 4B, Gulberg Heights',
  'Lahore',
  '54000',
  'card',
  'Shipped',
  8450, 0, 8450, 3570,
  now() - interval '2 days'
),
(
  '33333333-3333-4333-8333-333333333303',
  '11111111-1111-4111-8111-111111111111',
  'ORD-2026-1003',
  'Zainab Ahmed',
  'zainab.ahmed@example.com',
  '+92 333 5544332',
  'Block 5, Clifton',
  'Karachi',
  '75600',
  'cod',
  'Confirmed',
  7200, 0, 7200, 3100,
  now() - interval '1 day'
)
on conflict (tenant_id, order_number) do nothing;

insert into public.order_items (
  tenant_id, order_id, product_id, product_title, sku, variant_name, quantity, unit_price, unit_cost, line_total, image_url
) values
(
  '11111111-1111-4111-8111-111111111111',
  '33333333-3333-4333-8333-333333333301',
  '22222222-2222-4222-8222-222222222201',
  'Radiance Elixir 10% Niacinamide Serum',
  'MZ-SKN-201',
  '30ml Bottle',
  1, 3400, 1450, 3400,
  '/images/cat-skincare-serum.jpg'
),
(
  '11111111-1111-4111-8111-111111111111',
  '33333333-3333-4333-8333-333333333301',
  '22222222-2222-4222-8222-222222222202',
  'Velvet Rose Satin Matte Lipstick',
  'MZ-LIP-101',
  '01 Rose Petal',
  1, 1850, 780, 1850,
  '/images/cat-lips-tint.jpg'
),
(
  '11111111-1111-4111-8111-111111111111',
  '33333333-3333-4333-8333-333333333302',
  '22222222-2222-4222-8222-222222222203',
  'Alpha Fuel Charcoal & Caffeine Cleanser',
  'MZ-MEN-101',
  '150ml Tube',
  1, 1950, 820, 1950,
  '/images/prod-mens-cleanser.jpg'
),
(
  '11111111-1111-4111-8111-111111111111',
  '33333333-3333-4333-8333-333333333302',
  '22222222-2222-4222-8222-222222222204',
  'Amber Oud & Vanilla Blossom EDP',
  'MZ-FRG-501',
  '50ml Spray',
  1, 6500, 2750, 6500,
  '/images/cat-luxury-fragrance.jpg'
),
(
  '11111111-1111-4111-8111-111111111111',
  '33333333-3333-4333-8333-333333333303',
  '22222222-2222-4222-8222-222222222201',
  'Radiance Elixir 10% Niacinamide Serum',
  'MZ-SKN-201',
  '30ml Bottle',
  1, 3400, 1450, 3400,
  '/images/cat-skincare-serum.jpg'
),
(
  '11111111-1111-4111-8111-111111111111',
  '33333333-3333-4333-8333-333333333303',
  '22222222-2222-4222-8222-222222222205',
  'Hydra-Surge Botanical Night Cream',
  'MZ-SKN-202',
  '50g Jar',
  1, 3800, 1650, 3800,
  '/images/prod-night-cream.jpg'
);

insert into public.ad_spends (id, tenant_id, spend_date, channel, campaign_name, amount, notes)
values
(
  '44444444-4444-4444-8444-444444444401',
  '11111111-1111-4111-8111-111111111111',
  current_date - 5,
  'Meta Ads',
  'Niacinamide Glass Skin Reel',
  2200,
  'Instagram + Facebook conversion campaign'
),
(
  '44444444-4444-4444-8444-444444444402',
  '11111111-1111-4111-8111-111111111111',
  current_date - 2,
  'TikTok Ads',
  'Amber Oud & Men Grooming',
  1800,
  'Spark ads retargeting'
),
(
  '44444444-4444-4444-8444-444444444403',
  '11111111-1111-4111-8111-111111111111',
  current_date - 1,
  'Google Search',
  'Brand & Serum Keywords',
  1400,
  'Exact match skincare search'
)
on conflict do nothing;

-- >>> 002_superadmin_domains_isolation.sql
-- ============================================================================
-- Multi-Tenant SaaS Upgrade: Super Admin, Custom Domains, Strict Tenant RLS,
-- Normalized Tenant Tables & Subscription Expiry Enforcement
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend Tenants with Subdomain, Custom Domain, MRR Fee & Suspension State
-- ----------------------------------------------------------------------------
alter table public.tenants
  add column if not exists subdomain text,
  add column if not exists custom_domain text,
  add column if not exists custom_domain_verified boolean not null default false,
  add column if not exists domain_verification_json jsonb not null default '{}'::jsonb,
  add column if not exists monthly_fee numeric(10,2) not null default 29.00,
  add column if not exists is_suspended boolean not null default false;

update public.tenants
set subdomain = coalesce(subdomain, slug || '.localhost')
where subdomain is null;

create unique index if not exists idx_tenants_subdomain_unique
  on public.tenants(lower(subdomain))
  where subdomain is not null and subdomain <> '';

create unique index if not exists idx_tenants_custom_domain_unique
  on public.tenants(lower(custom_domain))
  where custom_domain is not null and custom_domain <> '';

-- Allow 'superadmin' role in profiles
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('superadmin', 'owner', 'manager', 'staff'));

-- ----------------------------------------------------------------------------
-- 2. Super Admin & Tenant Active Helpers for RLS
-- ----------------------------------------------------------------------------
create or replace function public.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'superadmin',
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'superadmin'
    ),
    false
  );
$$;

create or replace function public.is_tenant_active(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tenants t
    where t.id = p_tenant_id
      and t.is_suspended = false
      and t.subscription_status <> 'expired'
      and t.subscription_expires_at > now()
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. Tenant Theme Settings (Strictly Isolated by tenant_id)
-- ----------------------------------------------------------------------------
create table if not exists public.tenant_theme_settings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null unique references public.tenants(id) on delete cascade,
  theme_color text not null default '#0f172a',
  accent_color text not null default '#2563eb',
  background_color text not null default '#f8fafc',
  font_family text not null default 'Inter',
  announcement_bar text not null default 'Free shipping on orders over Rs 5,000',
  header_style text not null default 'clean' check (header_style in ('clean', 'centered', 'minimal')),
  footer_text text not null default 'Powered by Multi-Tenant Commerce SaaS',
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tenant_theme_settings_tenant
  on public.tenant_theme_settings(tenant_id);

-- ----------------------------------------------------------------------------
-- 4. Tenant Pages (Normalized CMS Pages Table Isolated by tenant_id)
-- ----------------------------------------------------------------------------
create table if not exists public.tenant_pages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  slug text not null,
  title text not null,
  is_published boolean not null default true,
  seo_title text,
  seo_description text,
  blocks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, slug)
);

create index if not exists idx_tenant_pages_tenant_slug
  on public.tenant_pages(tenant_id, slug);

-- Copy any existing rows from public.pages into public.tenant_pages
insert into public.tenant_pages (id, tenant_id, slug, title, is_published, seo_title, seo_description, blocks, created_at, updated_at)
select id, tenant_id, slug, title, is_published, seo_title, seo_description, blocks, created_at, updated_at
from public.pages
on conflict (tenant_id, slug) do nothing;

-- ----------------------------------------------------------------------------
-- 5. Customers (Tenant-Isolated Customer CRM)
-- ----------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null default '',
  city text not null default '',
  address text not null default '',
  orders_count integer not null default 0 check (orders_count >= 0),
  total_spent numeric(12,2) not null default 0 check (total_spent >= 0),
  last_order_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, email)
);

create index if not exists idx_customers_tenant_id
  on public.customers(tenant_id);
create index if not exists idx_customers_tenant_email
  on public.customers(tenant_id, email);

-- ----------------------------------------------------------------------------
-- 6. Marketing Expenses (Tenant-Isolated Ad Spend & CAC/ROI Tracking)
-- ----------------------------------------------------------------------------
create table if not exists public.marketing_expenses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  spend_date date not null default current_date,
  channel text not null default 'Meta Ads',
  campaign_name text not null,
  amount numeric(12,2) not null check (amount >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_marketing_expenses_tenant_date
  on public.marketing_expenses(tenant_id, spend_date desc);

insert into public.marketing_expenses (id, tenant_id, spend_date, channel, campaign_name, amount, notes, created_at)
select id, tenant_id, spend_date, channel, campaign_name, amount, notes, created_at
from public.ad_spends
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 7. Subscriptions (Tenant Billing & Renewal Ledger)
-- ----------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  plan text not null check (plan in ('Starter', 'Growth', 'Pro')),
  monthly_fee numeric(10,2) not null default 29.00 check (monthly_fee >= 0),
  status text not null default 'active' check (status in ('active', 'trial', 'expired', 'suspended')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_tenant_id
  on public.subscriptions(tenant_id, created_at desc);

-- ============================================================================
-- Enable Strict Row-Level Security (RLS) on All New & Existing Tables
-- ============================================================================
alter table public.tenant_theme_settings enable row level security;
alter table public.tenant_pages enable row level security;
alter table public.customers enable row level security;
alter table public.marketing_expenses enable row level security;
alter table public.subscriptions enable row level security;

-- Tenants: superadmin full control; tenant owners can update only when active
drop policy if exists "tenants_superadmin_all" on public.tenants;
create policy "tenants_superadmin_all"
  on public.tenants for all
  using (public.is_superadmin())
  with check (public.is_superadmin());

drop policy if exists "tenants_owner_update" on public.tenants;
create policy "tenants_owner_update"
  on public.tenants for update
  using (id = public.current_tenant_id() and public.is_tenant_active(id))
  with check (id = public.current_tenant_id() and public.is_tenant_active(id));

-- Tenant Theme Settings: public read for storefront rendering, tenant write when active
drop policy if exists "tenant_theme_public_read" on public.tenant_theme_settings;
create policy "tenant_theme_public_read"
  on public.tenant_theme_settings for select
  using (true);

drop policy if exists "tenant_theme_isolated_write" on public.tenant_theme_settings;
create policy "tenant_theme_isolated_write"
  on public.tenant_theme_settings for all
  using (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)))
  with check (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)));

-- Tenant Pages: public read for published pages, isolated write when active
drop policy if exists "tenant_pages_public_read" on public.tenant_pages;
create policy "tenant_pages_public_read"
  on public.tenant_pages for select
  using (is_published = true or tenant_id = public.current_tenant_id() or public.is_superadmin());

drop policy if exists "tenant_pages_isolated_write" on public.tenant_pages;
create policy "tenant_pages_isolated_write"
  on public.tenant_pages for all
  using (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)))
  with check (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)));

-- Products: enforce active subscription on tenant writes + superadmin access
drop policy if exists "products_tenant_write" on public.products;
create policy "products_tenant_write"
  on public.products for all
  using (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)))
  with check (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)));

-- Orders: lock storefront checkout insert & admin mutations when expired/suspended
drop policy if exists "orders_public_insert" on public.orders;
create policy "orders_public_insert"
  on public.orders for insert
  with check (public.is_tenant_active(tenant_id));

drop policy if exists "orders_tenant_all" on public.orders;
create policy "orders_tenant_all"
  on public.orders for all
  using (public.is_superadmin() or tenant_id = public.current_tenant_id())
  with check (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)));

-- Customers: strictly isolated by tenant_id; public checkout upsert only when tenant active
drop policy if exists "customers_tenant_isolation" on public.customers;
create policy "customers_tenant_isolation"
  on public.customers for all
  using (public.is_superadmin() or tenant_id = public.current_tenant_id())
  with check (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)));

-- Marketing Expenses: strictly isolated by tenant_id
drop policy if exists "marketing_expenses_tenant_isolation" on public.marketing_expenses;
create policy "marketing_expenses_tenant_isolation"
  on public.marketing_expenses for all
  using (public.is_superadmin() or tenant_id = public.current_tenant_id())
  with check (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)));

-- Subscriptions: readable by owning tenant, writable by superadmin
drop policy if exists "subscriptions_tenant_read" on public.subscriptions;
create policy "subscriptions_tenant_read"
  on public.subscriptions for select
  using (public.is_superadmin() or tenant_id = public.current_tenant_id());

drop policy if exists "subscriptions_superadmin_write" on public.subscriptions;
create policy "subscriptions_superadmin_write"
  on public.subscriptions for all
  using (public.is_superadmin())
  with check (public.is_superadmin());

-- ============================================================================
-- Seed Demo Theme Settings, Customers, Subscription & Additional Demo Products
-- ============================================================================
update public.tenants
set subdomain = 'demo.platform.local',
    monthly_fee = 79.00,
    is_suspended = false
where id = '11111111-1111-4111-8111-111111111111';

insert into public.tenant_theme_settings (
  tenant_id, theme_color, accent_color, background_color, font_family,
  announcement_bar, header_style, footer_text, logo_url
) values (
  '11111111-1111-4111-8111-111111111111',
  '#0f172a', '#2563eb', '#f8fafc', 'Inter',
  'Complimentary same-day dispatch on orders above Rs 4,500',
  'clean',
  'CodEnd E-Commerce â€” Clinical Skincare & Modern Grooming',
  '/codend-logo.svg'
)
on conflict (tenant_id) do nothing;

insert into public.subscriptions (
  tenant_id, plan, monthly_fee, status, starts_at, expires_at, notes
) values (
  '11111111-1111-4111-8111-111111111111',
  'Growth', 79.00, 'active', now(), now() + interval '30 days',
  'Initial seeded Growth subscription'
)
on conflict do nothing;

insert into public.customers (tenant_id, full_name, email, phone, city, address, orders_count, total_spent, last_order_at)
values
  ('11111111-1111-4111-8111-111111111111', 'Ayesha Khan', 'ayesha.khan@example.com', '+92 300 1234567', 'Islamabad', 'House 42, Street 8, F-7/2', 1, 5250, now() - interval '5 days'),
  ('11111111-1111-4111-8111-111111111111', 'Hassan Raza', 'hassan.raza@example.com', '+92 321 9876543', 'Lahore', 'Apt 4B, Gulberg Heights', 1, 8450, now() - interval '2 days'),
  ('11111111-1111-4111-8111-111111111111', 'Zainab Ahmed', 'zainab.ahmed@example.com', '+92 333 5544332', 'Karachi', 'Block 5, Clifton', 1, 7200, now() - interval '1 day')
on conflict (tenant_id, email) do nothing;

-- Seed additional products so demo storefront has 16 products for multi-page SEO pagination
insert into public.products (
  id, tenant_id, title, slug, sku, category, description, price, compare_at_price, cost_price, stock, image_url, variants, is_active, is_featured, seo_title, seo_description
) values
('22222222-2222-4222-8222-222222222209', '11111111-1111-4111-8111-111111111111', 'Argan & Rosemary Hair Repair Elixir', 'argan-rosemary-hair-repair-elixir', 'MZ-HAR-401', 'Haircare', 'Cold-pressed Moroccan Argan and Rosemary leaf oil to restore shine and reduce breakage.', 2650, 3100, 1050, 30, '/images/cat-haircare-oil.jpg', '[{"id":"v17","name":"60ml Bottle","sku":"MZ-HAR-401-60","stock":30,"priceDelta":0}]'::jsonb, true, true, 'Argan & Rosemary Hair Repair Elixir', 'Nourishing cold-pressed hair repair oil.'),
('22222222-2222-4222-8222-222222222210', '11111111-1111-4111-8111-111111111111', 'Vitamin C 15% Ferulic Brightening Drops', 'vitamin-c-15-ferulic-brightening-drops', 'MZ-SKN-203', 'Skincare', 'Stabilized L-Ascorbic Acid with Ferulic Acid for visible radiance and even skin tone.', 3950, 4600, 1680, 24, '/images/cat-skincare-serum.jpg', '[{"id":"v18","name":"30ml Amber Dropper","sku":"MZ-SKN-203-30","stock":24,"priceDelta":0}]'::jsonb, true, false, 'Vitamin C 15% Ferulic Brightening Drops', 'Antioxidant brightening serum.'),
('22222222-2222-4222-8222-222222222211', '11111111-1111-4111-8111-111111111111', 'Sandalwood & Bergamot Body Mist', 'sandalwood-bergamot-body-mist', 'MZ-FRG-502', 'Fragrance', 'Crisp Calabrian Bergamot layered over creamy Mysore Sandalwood for everyday freshness.', 2900, 3400, 1180, 20, '/images/cat-luxury-fragrance.jpg', '[{"id":"v19","name":"100ml Mist","sku":"MZ-FRG-502-100","stock":20,"priceDelta":0}]'::jsonb, true, false, 'Sandalwood & Bergamot Body Mist', 'Botanical woody citrus mist.'),
('22222222-2222-4222-8222-222222222212', '11111111-1111-4111-8111-111111111111', 'Matte Blur Poreless Setting Powder', 'matte-blur-poreless-setting-powder', 'MZ-MKP-302', 'Makeup', 'Micro-milled translucent finishing powder that blurs shine without flashback.', 2450, 2850, 960, 27, '/images/cat-makeup-foundation.jpg', '[{"id":"v20","name":"Translucent","sku":"MZ-MKP-302-TR","stock":27,"priceDelta":0}]'::jsonb, true, false, 'Matte Blur Poreless Setting Powder', 'Weightless oil-control setting powder.'),
('22222222-2222-4222-8222-222222222213', '11111111-1111-4111-8111-111111111111', 'Cedar & Vetiver Daily Matte Pomade', 'cedar-vetiver-daily-matte-pomade', 'MZ-MEN-103', 'Grooming', 'Water-soluble clay pomade delivering pliable medium-firm hold with natural matte texture.', 1750, 2100, 720, 32, '/images/cat-mens-grooming.jpg', '[{"id":"v21","name":"100g Tin","sku":"MZ-MEN-103-100","stock":32,"priceDelta":0}]'::jsonb, true, false, 'Cedar & Vetiver Daily Matte Pomade', 'Natural matte hold styling clay.'),
('22222222-2222-4222-8222-222222222214', '11111111-1111-4111-8111-111111111111', 'Cica & Panthenol Calming Gel Moisturizer', 'cica-panthenol-calming-gel-moisturizer', 'MZ-SKN-204', 'Skincare', 'Oil-free Centella Asiatica and 5% Panthenol gel that cools redness and hydrates fast.', 3100, 3600, 1290, 29, '/images/prod-night-cream.jpg', '[{"id":"v22","name":"50ml Tube","sku":"MZ-SKN-204-50","stock":29,"priceDelta":0}]'::jsonb, true, false, 'Cica & Panthenol Calming Gel Moisturizer', 'Soothing barrier hydration gel.'),
('22222222-2222-4222-8222-222222222215', '11111111-1111-4111-8111-111111111111', 'Rosewater Peptide Cheek & Lip Tint', 'rosewater-peptide-cheek-lip-tint', 'MZ-LIP-103', 'Makeup', 'Buildable dewy serum tint for cheeks and lips with Damascus Rosewater and Squalane.', 1650, 1950, 640, 38, '/images/prod-lip-gloss.jpg', '[{"id":"v23","name":"Berry Flush","sku":"MZ-LIP-103-BF","stock":38,"priceDelta":0}]'::jsonb, true, false, 'Rosewater Peptide Cheek & Lip Tint', 'Dewy multi-use cheek and lip tint.'),
('22222222-2222-4222-8222-222222222216', '11111111-1111-4111-8111-111111111111', 'Keratin & Biotin Strengthening Hair Mask', 'keratin-biotin-strengthening-hair-mask', 'MZ-HAR-402', 'Haircare', 'Intensive 5-minute bond repair mask with plant keratin, biotin, and shea butter.', 2950, 3500, 1240, 18, '/images/cat-haircare-oil.jpg', '[{"id":"v24","name":"200ml Tub","sku":"MZ-HAR-402-200","stock":18,"priceDelta":0}]'::jsonb, true, false, 'Keratin & Biotin Strengthening Hair Mask', 'Deep conditioning bond repair mask.')
on conflict (tenant_id, slug) do nothing;

-- >>> 003_order_tracking.sql
-- ============================================================================
-- Order Tracking Support (Admin-Allowed Tracking Numbers)
-- ============================================================================
alter table public.orders
  add column if not exists tracking_number text,
  add column if not exists tracking_enabled boolean not null default false;

create index if not exists idx_orders_tenant_tracking
  on public.orders(tenant_id, lower(tracking_number))
  where tracking_number is not null;

-- Seed tracking numbers on demo orders (1001 & 1002 enabled, 1003 pending admin allow)
update public.orders
set tracking_number = 'TRK-MZ-1001', tracking_enabled = true
where id = '33333333-3333-4333-8333-333333333301';

update public.orders
set tracking_number = 'TRK-MZ-1002', tracking_enabled = true
where id = '33333333-3333-4333-8333-333333333302';

update public.orders
set tracking_number = 'TRK-MZ-1003', tracking_enabled = false
where id = '33333333-3333-4333-8333-333333333303';

-- >>> 004_whatsapp_support.sql
-- ============================================================================
-- Optional WhatsApp Help Chat Number per Tenant
-- ============================================================================
alter table public.tenant_theme_settings
  add column if not exists whatsapp_number text;

update public.tenant_theme_settings
set whatsapp_number = '+923111786927'
where tenant_id = '11111111-1111-4111-8111-111111111111'
  and whatsapp_number is null;

-- >>> 005_social_links.sql
-- ============================================================================
-- Optional Social Media Links per Tenant (Footer Icons)
-- ============================================================================
alter table public.tenant_theme_settings
  add column if not exists twitter_url text,
  add column if not exists instagram_url text,
  add column if not exists facebook_url text;

update public.tenant_theme_settings
set
  twitter_url = coalesce(twitter_url, 'https://x.com/codendsolutions'),
  instagram_url = coalesce(instagram_url, 'https://instagram.com/codendsolutions'),
  facebook_url = coalesce(facebook_url, 'https://facebook.com/codendsolutions')
where tenant_id = '11111111-1111-4111-8111-111111111111';

-- >>> 006_checkout_shipping_promos.sql
-- ============================================================================
-- City-Wise Courier Delivery Rules & Promo Discount Codes per Tenant
-- ============================================================================
alter table public.tenant_theme_settings
  add column if not exists shipping_rules jsonb not null default '[]'::jsonb,
  add column if not exists promo_codes jsonb not null default '[]'::jsonb;

alter table public.orders
  add column if not exists discount_amount numeric(12,2) not null default 0,
  add column if not exists promo_code text,
  add column if not exists courier_company text;

update public.tenant_theme_settings
set
  shipping_rules = '[
    {"id":"sr-lhr-tcs","city":"Lahore","courier_name":"TCS Express","fee":200,"estimated_days":"1-2 Days","is_active":true},
    {"id":"sr-lhr-lpd","city":"Lahore","courier_name":"Leopards Courier","fee":180,"estimated_days":"1-2 Days","is_active":true},
    {"id":"sr-khi-tcs","city":"Karachi","courier_name":"TCS Express","fee":300,"estimated_days":"2-3 Days","is_active":true},
    {"id":"sr-khi-pex","city":"Karachi","courier_name":"PostEx COD","fee":250,"estimated_days":"2-3 Days","is_active":true},
    {"id":"sr-isb-lpd","city":"Islamabad","courier_name":"Leopards Courier","fee":220,"estimated_days":"1-2 Days","is_active":true},
    {"id":"sr-any-std","city":"*","courier_name":"Standard Courier","fee":350,"estimated_days":"3-5 Days","is_active":true}
  ]'::jsonb,
  promo_codes = '[
    {"id":"pr-10","code":"CODEND10","discount_type":"percent","discount_value":10,"min_subtotal":0,"is_active":true},
    {"id":"pr-500","code":"WELCOME500","discount_type":"fixed","discount_value":500,"min_subtotal":3000,"is_active":true}
  ]'::jsonb
where tenant_id = '11111111-1111-4111-8111-111111111111'
  and (shipping_rules = '[]'::jsonb or shipping_rules is null);

-- >>> 007_user_permissions.sql
-- Store team role permissions & active state on public.profiles
alter table if exists public.profiles
  add column if not exists permissions text[] default null,
  add column if not exists is_active boolean not null default true;

-- >>> 008_custom_domain_root_and_rls.sql
-- ============================================================================
-- Custom Domain Root Normalization, Verification Fields & Strict Tenant RLS
-- ============================================================================

-- 1. Add normalized root_domain, domain_verified, and ensure active default
alter table public.tenants
  add column if not exists root_domain text,
  add column if not exists domain_verified boolean not null default false;

alter table public.tenants
  alter column subscription_status set default 'active';

-- Backfill root_domain (normalized without www.) & sync domain_verified
update public.tenants
set root_domain = case
      when custom_domain is null or trim(custom_domain) = '' then null
      when lower(trim(custom_domain)) like 'www.%' then substr(lower(trim(custom_domain)), 5)
      else lower(trim(custom_domain))
    end,
    domain_verified = coalesce(custom_domain_verified, false)
where custom_domain is not null
  and (root_domain is null or domain_verified is distinct from custom_domain_verified);

create unique index if not exists idx_tenants_root_domain_unique
  on public.tenants(lower(root_domain))
  where root_domain is not null and root_domain <> '';

-- Keep custom_domain_verified and domain_verified mirrored at the DB layer
create or replace function public.sync_tenant_domain_fields()
returns trigger
language plpgsql
as $$
declare
  clean_custom text;
begin
  clean_custom := nullif(lower(trim(coalesce(new.custom_domain, ''))), '');
  new.custom_domain := clean_custom;

  if new.root_domain is not null and trim(new.root_domain) <> '' then
    new.root_domain := regexp_replace(lower(trim(new.root_domain)), '^www\.', '');
  elsif clean_custom is not null then
    new.root_domain := regexp_replace(clean_custom, '^www\.', '');
  else
    new.root_domain := null;
  end if;

  if tg_op = 'INSERT' then
    new.domain_verified := coalesce(new.domain_verified, new.custom_domain_verified, false);
    new.custom_domain_verified := new.domain_verified;
  else
    if new.domain_verified is distinct from old.domain_verified then
      new.custom_domain_verified := new.domain_verified;
    elsif new.custom_domain_verified is distinct from old.custom_domain_verified then
      new.domain_verified := new.custom_domain_verified;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_sync_tenant_domain_fields on public.tenants;
create trigger trg_sync_tenant_domain_fields
before insert or update on public.tenants
for each row
execute function public.sync_tenant_domain_fields();

-- 2. Verify & enforce RLS across ALL tenant-scoped operational tables
alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.pages enable row level security;
alter table public.tenant_pages enable row level security;
alter table public.tenant_theme_settings enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.customers enable row level security;
alter table public.marketing_expenses enable row level security;
alter table public.ad_spends enable row level security;
alter table public.subscriptions enable row level security;

-- Customers: ensure public checkout inserts/upserts remain tenant-scoped to active stores,
-- while reads/updates/deletes require owning tenant or superadmin.
drop policy if exists "customers_tenant_isolation" on public.customers;
create policy "customers_tenant_select"
  on public.customers for select
  using (public.is_superadmin() or tenant_id = public.current_tenant_id());

create policy "customers_tenant_insert"
  on public.customers for insert
  with check (
    public.is_superadmin()
    or (
      public.is_tenant_active(tenant_id)
      and (public.current_tenant_id() is null or tenant_id = public.current_tenant_id())
    )
  );

create policy "customers_tenant_update"
  on public.customers for update
  using (public.is_superadmin() or tenant_id = public.current_tenant_id())
  with check (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)));

create policy "customers_tenant_delete"
  on public.customers for delete
  using (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)));

-- Pages (legacy alias table) strictly aligned with superadmin + tenant isolation
drop policy if exists "pages_tenant_write" on public.pages;
create policy "pages_tenant_write"
  on public.pages for all
  using (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)))
  with check (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)));

-- Order Items: allow public checkout inserts only for active matching tenant orders; restrict reads/updates to tenant
drop policy if exists "order_items_public_insert" on public.order_items;
create policy "order_items_public_insert"
  on public.order_items for insert
  with check (
    public.is_tenant_active(tenant_id)
    and exists (
      select 1 from public.orders o
      where o.id = order_id and o.tenant_id = tenant_id
    )
  );

drop policy if exists "order_items_tenant_all" on public.order_items;
create policy "order_items_tenant_all"
  on public.order_items for all
  using (public.is_superadmin() or tenant_id = public.current_tenant_id())
  with check (public.is_superadmin() or (tenant_id = public.current_tenant_id() and public.is_tenant_active(tenant_id)));

-- Profiles: allow superadmin visibility while strictly isolating tenant staff/owners
drop policy if exists "profiles_tenant_isolation" on public.profiles;
create policy "profiles_tenant_isolation"
  on public.profiles for all
  using (public.is_superadmin() or tenant_id = public.current_tenant_id())
  with check (public.is_superadmin() or tenant_id = public.current_tenant_id());

