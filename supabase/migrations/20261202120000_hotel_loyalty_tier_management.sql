create or replace function public.get_hotel_loyalty_tiers_for_manager(target_organization_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null or not public.hotel_loyalty_has_manager_access(target_organization_id, auth.uid()) then
    raise exception 'Only this hotel''s finance manager can view loyalty tiers';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', tier.id,
      'name', tier.name,
      'minLifetimePoints', tier.min_lifetime_points,
      'benefits', to_jsonb(tier.benefits)
    ) order by tier.min_lifetime_points)
    from public.hotel_loyalty_tiers tier
    where tier.organization_id = target_organization_id
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.get_hotel_loyalty_tiers_for_manager(uuid) from public, anon;
grant execute on function public.get_hotel_loyalty_tiers_for_manager(uuid) to authenticated;

create or replace function public.save_hotel_loyalty_tier(
  target_organization_id uuid,
  target_tier_id uuid,
  target_name text,
  target_min_lifetime_points bigint,
  target_benefits text[]
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  saved_id uuid;
  normalized_name text := nullif(trim(target_name), '');
  normalized_benefits text[];
  previous_name text;
begin
  if auth.uid() is null or not public.hotel_loyalty_has_manager_access(target_organization_id, auth.uid()) then
    raise exception 'Only this hotel''s finance manager can manage loyalty tiers';
  end if;
  if normalized_name is null then
    raise exception 'Tier name is required';
  end if;
  if target_min_lifetime_points is null or target_min_lifetime_points < 0 then
    raise exception 'Tier starts at a number of points that cannot be negative';
  end if;

  select coalesce(array_agg(trimmed.benefit order by trimmed.position), '{}')
  into normalized_benefits
  from (
    select trim(benefit) as benefit, position
    from unnest(coalesce(target_benefits, '{}'::text[])) with ordinality as listed(benefit, position)
  ) trimmed
  where trimmed.benefit <> '';

  if exists (
    select 1 from public.hotel_loyalty_tiers tier
    where tier.organization_id = target_organization_id
      and tier.name = normalized_name
      and tier.id is distinct from target_tier_id
  ) then
    raise exception 'Another tier already uses this name';
  end if;
  if exists (
    select 1 from public.hotel_loyalty_tiers tier
    where tier.organization_id = target_organization_id
      and tier.min_lifetime_points = target_min_lifetime_points
      and tier.id is distinct from target_tier_id
  ) then
    raise exception 'Another tier already starts at this many points';
  end if;

  if target_tier_id is null then
    insert into public.hotel_loyalty_tiers (organization_id, name, min_lifetime_points, benefits)
    values (target_organization_id, normalized_name, target_min_lifetime_points, normalized_benefits)
    returning id into saved_id;
  else
    select tier.name into previous_name
    from public.hotel_loyalty_tiers tier
    where tier.id = target_tier_id and tier.organization_id = target_organization_id
    for update;
    if previous_name is null then
      raise exception 'Tier was not found for this hotel';
    end if;

    update public.hotel_loyalty_tiers set
      name = normalized_name,
      min_lifetime_points = target_min_lifetime_points,
      benefits = normalized_benefits,
      updated_at = now()
    where id = target_tier_id and organization_id = target_organization_id
    returning id into saved_id;

    if previous_name <> normalized_name then
      update public.hotel_loyalty_offers set
        min_tier_name = normalized_name,
        updated_at = now()
      where organization_id = target_organization_id and min_tier_name = previous_name;
    end if;
  end if;

  return saved_id;
end;
$$;

revoke all on function public.save_hotel_loyalty_tier(uuid, uuid, text, bigint, text[]) from public, anon;
grant execute on function public.save_hotel_loyalty_tier(uuid, uuid, text, bigint, text[]) to authenticated;

create or replace function public.delete_hotel_loyalty_tier(target_organization_id uuid, target_tier_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  tier_name text;
begin
  if auth.uid() is null or not public.hotel_loyalty_has_manager_access(target_organization_id, auth.uid()) then
    raise exception 'Only this hotel''s finance manager can manage loyalty tiers';
  end if;

  select tier.name into tier_name
  from public.hotel_loyalty_tiers tier
  where tier.id = target_tier_id and tier.organization_id = target_organization_id;
  if tier_name is null then
    raise exception 'Tier was not found for this hotel';
  end if;

  if exists (
    select 1 from public.hotel_loyalty_offers offer
    where offer.organization_id = target_organization_id
      and offer.audience = 'tier'
      and offer.min_tier_name = tier_name
  ) then
    raise exception 'Change or delete the tier offers that use this tier first';
  end if;

  delete from public.hotel_loyalty_tiers
  where id = target_tier_id and organization_id = target_organization_id;
end;
$$;

revoke all on function public.delete_hotel_loyalty_tier(uuid, uuid) from public, anon;
grant execute on function public.delete_hotel_loyalty_tier(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
