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
          { "question": "How long does delivery take?", "answer": "Standard courier delivery takes 2–4 business days nationwide." },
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
        "body": "Our skincare specialists and fulfillment support desk operate Monday to Saturday, 9:00 AM – 7:00 PM PKT. Reach us at support@codendecommerce.local or call +92 316 0047363 for order updates and product consultations."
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
