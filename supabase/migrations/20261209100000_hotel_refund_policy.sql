alter table public.hotel_tenant_settings
  add column if not exists refund_policy jsonb not null default '{}'::jsonb;

grant update (refund_policy, updated_at) on public.hotel_tenant_settings to service_role;
