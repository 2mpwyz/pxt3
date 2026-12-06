alter table public.hotel_tenant_settings
  add column if not exists privacy_contact_email text,
  add column if not exists privacy_contact_address text;

grant update (privacy_contact_email, privacy_contact_address, updated_at) on public.hotel_tenant_settings to service_role;

drop function if exists public.resolve_hotel_tenant(text);
create function public.resolve_hotel_tenant(target_hostname text)
returns table (
  organization_id uuid,
  name text,
  domain text,
  logo_url text,
  primary_color text,
  accent_color text,
  contact_phone text,
  contact_email text,
  contact_address text,
  staff_contact_phone text,
  staff_contact_email text,
  staff_contact_address text,
  hotel_classification smallint,
  privacy_contact_email text,
  privacy_contact_address text
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select settings.organization_id,
         settings.display_name,
         domains.domain,
         settings.logo_url,
         settings.primary_color,
         settings.accent_color,
         settings.contact_phone,
         settings.contact_email,
         settings.contact_address,
         settings.staff_contact_phone,
         settings.staff_contact_email,
         settings.staff_contact_address,
         organizations.hotel_classification,
         settings.privacy_contact_email,
         settings.privacy_contact_address
    from public.hotel_tenant_domains domains
    join public.hotel_tenant_settings settings using (organization_id)
    left join public.books_organizations organizations on organizations.id = settings.organization_id
   where domains.domain = lower(trim(target_hostname))
     and domains.verification_status in ('verified', 'legacy')
     and settings.is_active;
$$;
revoke all on function public.resolve_hotel_tenant(text) from public, anon, authenticated;
grant execute on function public.resolve_hotel_tenant(text) to service_role;
