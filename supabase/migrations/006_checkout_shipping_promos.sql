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
