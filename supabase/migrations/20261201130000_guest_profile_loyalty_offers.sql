create table if not exists public.hotel_loyalty_offers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.hotel_loyalty_programs(organization_id) on delete cascade,
  title text not null check (btrim(title) <> ''),
  description text not null check (btrim(description) <> ''),
  emoji text not null default '🎁',
  audience text not null check (audience in ('everyone', 'birthday', 'tier')),
  min_tier_name text,
  valid_until date,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, title),
  check (audience <> 'tier' or min_tier_name is not null)
);

alter table public.hotel_loyalty_offers enable row level security;
revoke all on public.hotel_loyalty_offers from public, anon, authenticated;
grant select, insert, update, delete on public.hotel_loyalty_offers to service_role;

create or replace function public.seed_hotel_loyalty_offers(target_organization_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.hotel_loyalty_offers (organization_id, title, description, emoji, audience, min_tier_name, valid_until, display_order)
  values
    (target_organization_id, 'Birthday Celebration Special', 'Free birthday cake + 30% off dinner for two', '🎂', 'birthday', null, null, 1),
    (target_organization_id, 'Gold Member Exclusive', 'Complimentary spa day with any 2-night stay', '💆', 'tier', 'Gold Special', null, 2),
    (target_organization_id, 'Friend Referral Bonus', 'Earn 1000 points for each successful referral', '👥', 'everyone', null, null, 3)
  on conflict (organization_id, title) do nothing;
end;
$$;
revoke all on function public.seed_hotel_loyalty_offers(uuid) from public, anon, authenticated;

select public.seed_hotel_loyalty_offers('1eb1ae99-b830-4915-95c4-e3a3eeed0119'::uuid);

create or replace function public.get_hotel_loyalty_program_for_tenant(target_organization_id uuid, target_user_id uuid)
returns jsonb language plpgsql stable security definer set search_path = pg_catalog, public
as $$
declare result jsonb;
begin
  if target_organization_id is null or target_user_id is null then
    raise exception 'Hotel and user are required';
  end if;
  select jsonb_build_object(
    'organizationId', program.organization_id, 'organizationName', organization.name,
    'programName', program.program_name, 'availablePoints', coalesce(account.available_points, 0),
    'lifetimePoints', coalesce(account.lifetime_points_earned, 0), 'debtPoints', coalesce(account.debt_points, 0),
    'enrolled', coalesce(account.is_enrolled, false), 'referralCode', account.referral_code,
    'programEnabled', program.program_enabled, 'redemptionEnabled', false,
    'referrals', jsonb_build_object(
      'total', (select count(*) from public.hotel_loyalty_referrals referral where referral.organization_id = program.organization_id and referral.referrer_user_id = target_user_id),
      'qualified', (select count(*) from public.hotel_loyalty_referrals referral where referral.organization_id = program.organization_id and referral.referrer_user_id = target_user_id and referral.status = 'qualified'),
      'pending', (select count(*) from public.hotel_loyalty_referrals referral where referral.organization_id = program.organization_id and referral.referrer_user_id = target_user_id and referral.status = 'pending'),
      'pointsEarned', coalesce((select sum(points_delta) from public.hotel_loyalty_ledger_entries where organization_id = program.organization_id and user_id = target_user_id and entry_type = 'referral_earn'), 0)
    ),
    'entries', coalesce((select jsonb_agg(jsonb_build_object('id', recent.id, 'entryType', recent.entry_type, 'pointsDelta', recent.points_delta, 'description', recent.description, 'createdAt', recent.created_at) order by recent.created_at desc) from (select id, entry_type, points_delta, description, created_at from public.hotel_loyalty_ledger_entries where organization_id = program.organization_id and user_id = target_user_id order by created_at desc limit 30) recent), '[]'::jsonb),
    'policy', jsonb_build_object('pointsPer1000Ugx', program.points_per_1000_ugx, 'guestReferralMinimumUgx', program.guest_referral_minimum_ugx, 'referrerBonusPoints', program.referrer_bonus_points, 'inviteeBonusPoints', program.invitee_bonus_points, 'taskApprovalPoints', program.task_approval_points, 'monthlyTaskPointsCap', program.monthly_task_points_cap, 'ugxValuePerPoint', program.ugx_value_per_point, 'programEnabled', program.program_enabled, 'redemptionEnabled', false, 'pointsExpire', false),
    'tiers', coalesce((select jsonb_agg(jsonb_build_object('name', tier.name, 'minLifetimePoints', tier.min_lifetime_points, 'benefits', to_jsonb(tier.benefits)) order by tier.min_lifetime_points) from public.hotel_loyalty_tiers tier where tier.organization_id = program.organization_id), '[]'::jsonb),
    'earningActivities', coalesce((select jsonb_agg(jsonb_build_object('activity', activity.activity, 'pointsLabel', activity.points_label, 'iconKey', activity.icon_key) order by activity.display_order, activity.activity) from public.hotel_loyalty_earning_activities activity where activity.organization_id = program.organization_id), '[]'::jsonb),
    'offers', coalesce((select jsonb_agg(jsonb_build_object('id', offer.id, 'title', offer.title, 'description', offer.description, 'emoji', offer.emoji, 'audience', offer.audience, 'validUntil', offer.valid_until) order by offer.display_order, offer.title) from public.hotel_loyalty_offers offer where offer.organization_id = program.organization_id and offer.is_active and (offer.valid_until is null or offer.valid_until >= current_date) and (offer.audience <> 'tier' or exists (select 1 from public.hotel_loyalty_tiers tier where tier.organization_id = offer.organization_id and tier.name = offer.min_tier_name and tier.min_lifetime_points <= coalesce(account.lifetime_points_earned, 0)))), '[]'::jsonb)
  ) into result
  from public.hotel_loyalty_programs program
  join public.books_organizations organization on organization.id = program.organization_id
  left join public.hotel_loyalty_accounts account on account.organization_id = program.organization_id and account.user_id = target_user_id
  where program.organization_id = target_organization_id
    and (program.program_enabled or account.user_id is not null);
  return result;
end;
$$;
revoke all on function public.get_hotel_loyalty_program_for_tenant(uuid, uuid) from public, anon, authenticated;
grant execute on function public.get_hotel_loyalty_program_for_tenant(uuid, uuid) to service_role;

notify pgrst, 'reload schema';
