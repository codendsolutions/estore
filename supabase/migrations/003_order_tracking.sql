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
