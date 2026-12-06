begin;

alter table public.hotel_loyalty_programs
  add column if not exists staff_referrer_bonus_points integer not null default 250
  check (staff_referrer_bonus_points > 0),
  add column if not exists staff_invitee_bonus_points integer not null default 250
  check (staff_invitee_bonus_points > 0);

update public.hotel_loyalty_programs
   set staff_referrer_bonus_points = referrer_bonus_points,
       staff_invitee_bonus_points = invitee_bonus_points;

drop function if exists public.configure_hotel_loyalty_program(uuid, text, integer, numeric, integer, integer, integer, integer, numeric, text, text, boolean);
drop function if exists public.configure_hotel_loyalty_program(uuid, text, integer, numeric, integer, integer, integer, integer, integer, numeric, text, text, boolean);

create or replace function public.configure_hotel_loyalty_program(
  target_organization_id uuid,
  target_program_name text,
  target_points_per_1000_ugx integer,
  target_guest_referral_minimum_ugx numeric,
  target_referrer_bonus_points integer,
  target_staff_referrer_bonus_points integer,
  target_invitee_bonus_points integer,
  target_staff_invitee_bonus_points integer,
  target_task_approval_points integer,
  target_monthly_task_points_cap integer,
  target_ugx_value_per_point numeric,
  target_expense_account_code text,
  target_liability_account_code text,
  target_enable boolean default false
)
returns void language plpgsql security definer set search_path = pg_catalog, public
as $$
declare expense_type text; liability_type text;
begin
  if auth.uid() is null or not public.hotel_loyalty_has_manager_access(target_organization_id) then
    raise exception 'Only this hotel''s finance manager can configure rewards';
  end if;
  if target_points_per_1000_ugx <= 0 or target_guest_referral_minimum_ugx <= 0
     or target_referrer_bonus_points <= 0 or target_staff_referrer_bonus_points <= 0
     or target_invitee_bonus_points <= 0 or target_staff_invitee_bonus_points <= 0
     or target_task_approval_points <= 0 or target_monthly_task_points_cap <= 0
     or target_ugx_value_per_point <= 0
     or target_guest_referral_minimum_ugx::text in ('NaN', 'Infinity', '-Infinity')
     or target_ugx_value_per_point::text in ('NaN', 'Infinity', '-Infinity') then
    raise exception 'Rewards values must be finite and positive';
  end if;
  if target_enable then
    if nullif(trim(target_expense_account_code), '') is null or nullif(trim(target_liability_account_code), '') is null
       or trim(target_expense_account_code) = trim(target_liability_account_code) then
      raise exception 'Distinct expense and liability Books account codes are required before activation';
    end if;
    select type into expense_type from public.books_accounts where organization_id = target_organization_id and code = trim(target_expense_account_code);
    select type into liability_type from public.books_accounts where organization_id = target_organization_id and code = trim(target_liability_account_code);
    if expense_type is distinct from 'expense' or liability_type is distinct from 'liability' then raise exception 'Books account types do not match the rewards posting requirements'; end if;
    if (select base_currency from public.books_organizations where id = target_organization_id) <> 'UGX' then
      raise exception 'Hotel loyalty Books organization must use UGX';
    end if;
  end if;
  insert into public.hotel_loyalty_programs (
    organization_id, program_name, points_per_1000_ugx, guest_referral_minimum_ugx,
    referrer_bonus_points, staff_referrer_bonus_points, invitee_bonus_points, staff_invitee_bonus_points,
    task_approval_points, monthly_task_points_cap,
    ugx_value_per_point, books_expense_account_code, books_liability_account_code, program_enabled, redemption_enabled, updated_at
  ) values (
    target_organization_id, coalesce(nullif(trim(target_program_name), ''), 'Hotel Rewards'),
    target_points_per_1000_ugx, target_guest_referral_minimum_ugx, target_referrer_bonus_points,
    target_staff_referrer_bonus_points, target_invitee_bonus_points, target_staff_invitee_bonus_points,
    target_task_approval_points, target_monthly_task_points_cap,
    target_ugx_value_per_point, nullif(trim(target_expense_account_code), ''),
    nullif(trim(target_liability_account_code), ''), target_enable, false, now()
  ) on conflict (organization_id) do update set
    program_name = excluded.program_name, points_per_1000_ugx = excluded.points_per_1000_ugx,
    guest_referral_minimum_ugx = excluded.guest_referral_minimum_ugx,
    referrer_bonus_points = excluded.referrer_bonus_points, staff_referrer_bonus_points = excluded.staff_referrer_bonus_points,
    invitee_bonus_points = excluded.invitee_bonus_points, staff_invitee_bonus_points = excluded.staff_invitee_bonus_points,
    task_approval_points = excluded.task_approval_points, monthly_task_points_cap = excluded.monthly_task_points_cap,
    ugx_value_per_point = excluded.ugx_value_per_point,
    books_expense_account_code = excluded.books_expense_account_code,
    books_liability_account_code = excluded.books_liability_account_code,
    program_enabled = excluded.program_enabled, redemption_enabled = false, updated_at = now();
end;
$$;
revoke all on function public.configure_hotel_loyalty_program(uuid, text, integer, numeric, integer, integer, integer, integer, integer, integer, numeric, text, text, boolean) from public, anon;
grant execute on function public.configure_hotel_loyalty_program(uuid, text, integer, numeric, integer, integer, integer, integer, integer, integer, numeric, text, text, boolean) to authenticated;

create or replace function public.get_hotel_loyalty_manager_settings(target_organization_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  organization_currency text;
  program_settings jsonb;
begin
  if auth.uid() is null
     or not public.hotel_loyalty_has_manager_access(target_organization_id, auth.uid()) then
    raise exception 'Only this hotel''s finance manager can view rewards settings';
  end if;

  select organization.base_currency::text
    into organization_currency
    from public.books_organizations organization
   where organization.id = target_organization_id;

  if not found then
    raise exception 'Hotel Books organization was not found';
  end if;

  select jsonb_build_object(
    'programName', program.program_name,
    'pointsPer1000Ugx', program.points_per_1000_ugx,
    'guestReferralMinimumUgx', program.guest_referral_minimum_ugx,
    'referrerBonusPoints', program.referrer_bonus_points,
    'staffReferrerBonusPoints', program.staff_referrer_bonus_points,
    'inviteeBonusPoints', program.invitee_bonus_points,
    'staffInviteeBonusPoints', program.staff_invitee_bonus_points,
    'taskApprovalPoints', program.task_approval_points,
    'monthlyTaskPointsCap', program.monthly_task_points_cap,
    'ugxValuePerPoint', program.ugx_value_per_point,
    'booksExpenseAccountCode', program.books_expense_account_code,
    'booksLiabilityAccountCode', program.books_liability_account_code,
    'programEnabled', program.program_enabled
  )
    into program_settings
    from public.hotel_loyalty_programs program
   where program.organization_id = target_organization_id;

  return jsonb_build_object(
    'organizationId', target_organization_id,
    'baseCurrency', organization_currency,
    'program', program_settings
  );
end;
$$;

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
    'policy', jsonb_build_object('pointsPer1000Ugx', program.points_per_1000_ugx, 'guestReferralMinimumUgx', program.guest_referral_minimum_ugx, 'referrerBonusPoints', program.referrer_bonus_points, 'staffReferrerBonusPoints', program.staff_referrer_bonus_points, 'inviteeBonusPoints', program.invitee_bonus_points, 'staffInviteeBonusPoints', program.staff_invitee_bonus_points, 'taskApprovalPoints', program.task_approval_points, 'monthlyTaskPointsCap', program.monthly_task_points_cap, 'ugxValuePerPoint', program.ugx_value_per_point, 'programEnabled', program.program_enabled, 'redemptionEnabled', false, 'pointsExpire', false),
    'tiers', coalesce((select jsonb_agg(jsonb_build_object('name', tier.name, 'minLifetimePoints', tier.min_lifetime_points, 'benefits', to_jsonb(tier.benefits)) order by tier.min_lifetime_points) from public.hotel_loyalty_tiers tier where tier.organization_id = program.organization_id), '[]'::jsonb),
    'earningActivities', coalesce((select jsonb_agg(jsonb_build_object('activity', activity.activity, 'pointsLabel', activity.points_label, 'iconKey', activity.icon_key) order by activity.display_order, activity.activity) from public.hotel_loyalty_earning_activities activity where activity.organization_id = program.organization_id), '[]'::jsonb),
    'offers', coalesce((select jsonb_agg(jsonb_build_object('id', offer.id, 'title', offer.title, 'description', offer.description, 'emoji', offer.emoji, 'audience', offer.audience, 'validUntil', offer.valid_until, 'actionPath', offer.action_path) order by offer.display_order, offer.title) from public.hotel_loyalty_offers offer where offer.organization_id = program.organization_id and offer.is_active and (offer.valid_until is null or offer.valid_until >= current_date) and (offer.audience <> 'tier' or exists (select 1 from public.hotel_loyalty_tiers tier where tier.organization_id = offer.organization_id and tier.name = offer.min_tier_name and tier.min_lifetime_points <= coalesce(account.lifetime_points_earned, 0)))), '[]'::jsonb)
  ) into result
  from public.hotel_loyalty_programs program
  join public.books_organizations organization on organization.id = program.organization_id
  left join public.hotel_loyalty_accounts account on account.organization_id = program.organization_id and account.user_id = target_user_id
  where program.organization_id = target_organization_id
    and (program.program_enabled or account.user_id is not null);
  return result;
end;
$$;

create or replace function public.qualify_hotel_loyalty_referral(
  target_organization_id uuid, target_user_id uuid, target_qualification_type text,
  target_source_type text, target_source_id uuid, target_purchase_ugx numeric default null
)
returns void language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
  referral_row public.hotel_loyalty_referrals%rowtype;
  program_row public.hotel_loyalty_programs%rowtype;
  referrer_reward_points integer;
  invitee_reward_points integer;
begin
  select * into program_row from public.hotel_loyalty_programs where organization_id = target_organization_id and program_enabled;
  if not found then return; end if;
  if target_qualification_type = 'purchase' then
    if target_purchase_ugx < program_row.guest_referral_minimum_ugx
       or not exists (select 1 from public.user_profiles where user_id = target_user_id and role = 'guest') then return; end if;
    if exists (
      select 1 from public.hotel_loyalty_award_queue prior
      where prior.organization_id = target_organization_id and prior.user_id = target_user_id
        and (prior.source_created_at, prior.id) < (
          select current.source_created_at, current.id from public.hotel_loyalty_award_queue current
          where current.organization_id = target_organization_id and current.source_type = target_source_type and current.source_id = target_source_id
        )
    ) then return; end if;
  elsif target_qualification_type = 'task' then
    if not exists (
      select 1 from public.task_reports report join public.tasks task on task.id = report.task_id
      join public.user_profiles worker on worker.id = report.worker_id
      where report.task_id = target_source_id and report.status = 'approved' and task.status = 'completed'
        and task.organization_id = target_organization_id and worker.user_id = target_user_id
    ) or exists (
      select 1 from public.task_reports prior_report join public.tasks prior_task on prior_task.id = prior_report.task_id
      join public.user_profiles worker on worker.id = prior_report.worker_id
      where prior_report.status = 'approved' and prior_task.status = 'completed'
        and prior_task.organization_id = target_organization_id and worker.user_id = target_user_id
        and prior_task.id <> target_source_id
    ) then return; end if;
  elsif target_qualification_type = 'manager_listing' then
    if not exists (select 1 from public.hotel_rooms room where room.id = target_source_id
      and room.organization_id = target_organization_id and room.status = 'published' and room.created_by = target_user_id)
       or exists (select 1 from public.hotel_rooms prior_room where prior_room.organization_id = target_organization_id
        and prior_room.created_by = target_user_id and prior_room.status = 'published' and prior_room.id <> target_source_id) then return; end if;
  else return;
  end if;
  select * into referral_row from public.hotel_loyalty_referrals
   where organization_id = target_organization_id and referred_user_id = target_user_id and status = 'pending' for update;
  if not found
     or not exists (select 1 from public.hotel_loyalty_accounts where organization_id = target_organization_id and user_id = referral_row.referrer_user_id and is_enrolled)
     or not exists (select 1 from public.hotel_loyalty_accounts where organization_id = target_organization_id and user_id = target_user_id and is_enrolled) then return; end if;
  if target_qualification_type = 'purchase' then
    referrer_reward_points := program_row.referrer_bonus_points;
    invitee_reward_points := program_row.invitee_bonus_points;
  else
    referrer_reward_points := program_row.staff_referrer_bonus_points;
    invitee_reward_points := program_row.staff_invitee_bonus_points;
  end if;
  update public.hotel_loyalty_referrals set status = 'qualified', qualification_type = target_qualification_type,
    qualification_source_type = target_source_type, qualification_source_id = target_source_id,
    referrer_points = referrer_reward_points, invitee_points = invitee_reward_points,
    qualified_at = now() where id = referral_row.id;
  perform public.apply_hotel_loyalty_delta(target_organization_id, referral_row.referrer_user_id, 'referral_earn',
    referrer_reward_points, 'hotel_referral', referral_row.id, 'Qualified hotel referral reward');
  perform public.apply_hotel_loyalty_delta(target_organization_id, target_user_id, 'referral_welcome',
    invitee_reward_points, 'hotel_referral', referral_row.id, 'Hotel referral welcome reward');
end;
$$;

notify pgrst, 'reload schema';

commit;
