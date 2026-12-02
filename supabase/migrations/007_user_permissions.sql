-- Store team role permissions & active state on public.profiles
alter table if exists public.profiles
  add column if not exists permissions text[] default null,
  add column if not exists is_active boolean not null default true;
