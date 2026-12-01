-- ============================================================================
-- Optional WhatsApp Help Chat Number per Tenant
-- ============================================================================
alter table public.tenant_theme_settings
  add column if not exists whatsapp_number text;

update public.tenant_theme_settings
set whatsapp_number = '+923160047363'
where tenant_id = '11111111-1111-4111-8111-111111111111'
  and whatsapp_number is null;
