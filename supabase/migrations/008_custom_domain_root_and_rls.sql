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
