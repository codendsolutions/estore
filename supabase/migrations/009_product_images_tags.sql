-- Add multi-image gallery and searchable tags support to products
alter table public.products
  add column if not exists images jsonb not null default '[]'::jsonb,
  add column if not exists tags jsonb not null default '[]'::jsonb;
