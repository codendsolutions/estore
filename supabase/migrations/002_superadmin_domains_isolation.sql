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
  'CodEnd E-Commerce — Clinical Skincare & Modern Grooming',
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
