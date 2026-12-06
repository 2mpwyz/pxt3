create table if not exists public.hotel_loyalty_tiers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.hotel_loyalty_programs(organization_id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  min_lifetime_points bigint not null check (min_lifetime_points >= 0),
  benefits text[] not null default '{}',
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name),
  unique (organization_id, min_lifetime_points)
);

create table if not exists public.hotel_loyalty_earning_activities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.hotel_loyalty_programs(organization_id) on delete cascade,
  activity text not null check (btrim(activity) <> ''),
  points_label text not null check (btrim(points_label) <> ''),
  icon_key text not null check (icon_key in ('Hotel', 'Utensils', 'Sparkles', 'Calendar', 'Star', 'Users')),
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, activity)
);

alter table public.hotel_loyalty_tiers enable row level security;
alter table public.hotel_loyalty_earning_activities enable row level security;
revoke all on public.hotel_loyalty_tiers, public.hotel_loyalty_earning_activities from public, anon, authenticated;
grant select, insert, update, delete on public.hotel_loyalty_tiers, public.hotel_loyalty_earning_activities to service_role;

insert into public.hotel_loyalty_tiers (organization_id, name, min_lifetime_points, benefits, display_order)
select program.organization_id, tier.name, tier.min_lifetime_points, tier.benefits, tier.display_order
from public.hotel_loyalty_programs program
cross join (values
  ('Gold Special', 0::bigint, array[
    'Priority booking access',
    '25% off dining',
    'Free room upgrades (subject to availability)',
    'Late checkout until 2 PM',
    'Complimentary spa access',
    'Personal concierge service'
  ]::text[], 1),
  ('Platinum Special', 50000::bigint, array[
    'All Gold benefits',
    '50% off dining',
    'Guaranteed room upgrades',
    'Late checkout until 4 PM',
    'Free airport transfers',
    'Annual free night stay'
  ]::text[], 2)
) as tier(name, min_lifetime_points, benefits, display_order)
where program.organization_id = '1eb1ae99-b830-4915-95c4-e3a3eeed0119'::uuid
on conflict (organization_id, name) do nothing;

insert into public.hotel_loyalty_earning_activities (organization_id, activity, points_label, icon_key, display_order)
select program.organization_id, activity.activity, activity.points_label, activity.icon_key, activity.display_order
from public.hotel_loyalty_programs program
cross join (values
  ('Room Booking', '10 points per $1 spent', 'Hotel', 1),
  ('Dining', '5 points per $1 spent', 'Utensils', 2),
  ('Spa Services', '8 points per $1 spent', 'Sparkles', 3),
  ('Events & Activities', '6 points per $1 spent', 'Calendar', 4),
  ('Reviews with Photos', '200 bonus points', 'Star', 5),
  ('Friend Referrals', '1000 bonus points', 'Users', 6)
) as activity(activity, points_label, icon_key, display_order)
where program.organization_id = '1eb1ae99-b830-4915-95c4-e3a3eeed0119'::uuid
on conflict (organization_id, activity) do nothing;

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
    'earningActivities', coalesce((select jsonb_agg(jsonb_build_object('activity', activity.activity, 'pointsLabel', activity.points_label, 'iconKey', activity.icon_key) order by activity.display_order, activity.activity) from public.hotel_loyalty_earning_activities activity where activity.organization_id = program.organization_id), '[]'::jsonb)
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
