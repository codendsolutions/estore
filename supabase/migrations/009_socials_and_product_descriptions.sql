-- Optional columns for dynamic social links & product short/long descriptions + Before & After image
alter table if exists public.tenant_theme_settings
  add column if not exists social_links jsonb not null default '[]'::jsonb;

alter table if exists public.products
  add column if not exists short_description text not null default '',
  add column if not exists long_description text not null default '',
  add column if not exists before_after_image_url text default null;
