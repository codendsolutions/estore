-- Create tables for Refunds, Contact Messages, and Recycle Bin
create table if not exists public.refund_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  order_number text not null,
  customer_name text not null,
  customer_email text not null default '',
  customer_phone text default '',
  reason text not null default '',
  amount numeric not null default 0,
  status text not null default 'Pending',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  email text not null,
  phone text default '',
  subject text not null default 'General Inquiry',
  message text not null,
  status text not null default 'New',
  created_at timestamptz not null default now()
);

create table if not exists public.recycle_bin_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  source text not null,
  item_id text not null default '',
  title text not null,
  payload jsonb not null default '{}'::jsonb,
  deleted_by text default '',
  deleted_at timestamptz not null default now()
);
