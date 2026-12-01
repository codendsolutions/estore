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
