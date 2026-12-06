create or replace function public.apply_hotel_loyalty_referral(supplied_code text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  target_user_id uuid := auth.uid();
  target_user_created_at timestamptz;
  tenant_id uuid;
  inviter_id uuid;
  normalized_code text := upper(trim(supplied_code));
begin
  if target_user_id is null then
    raise exception 'Sign in to apply a referral';
  end if;

  select created_at
    into target_user_created_at
    from auth.users
   where id = target_user_id;

  if target_user_created_at is null or target_user_created_at < now() - interval '24 hours' then
    return;
  end if;

  if normalized_code is null or normalized_code = '' then
    return;
  end if;

  select account.organization_id, account.user_id
    into tenant_id, inviter_id
    from public.hotel_loyalty_accounts account
    join public.hotel_loyalty_programs program
      on program.organization_id = account.organization_id
     and program.program_enabled
   where account.referral_code = normalized_code
   order by account.organization_id
   limit 1;

  if tenant_id is null or inviter_id = target_user_id then
    return;
  end if;

  perform public.hotel_loyalty_make_account(tenant_id, target_user_id);

  insert into public.hotel_loyalty_referrals (
    organization_id,
    referrer_user_id,
    referred_user_id,
    referral_code
  ) values (
    tenant_id,
    inviter_id,
    target_user_id,
    normalized_code
  )
  on conflict (organization_id, referred_user_id) do nothing;
end;
$$;

revoke all on function public.apply_hotel_loyalty_referral(text) from public, anon;
grant execute on function public.apply_hotel_loyalty_referral(text) to authenticated;
