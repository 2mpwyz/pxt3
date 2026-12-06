create or replace function public.get_hotel_loyalty_offers_for_manager(target_organization_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null or not public.hotel_loyalty_has_manager_access(target_organization_id, auth.uid()) then
    raise exception 'Only this hotel''s finance manager can view rewards offers';
  end if;

  return jsonb_build_object(
    'offers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', offer.id,
        'title', offer.title,
        'description', offer.description,
        'emoji', offer.emoji,
        'audience', offer.audience,
        'minTierName', offer.min_tier_name,
        'validUntil', offer.valid_until,
        'displayOrder', offer.display_order,
        'isActive', offer.is_active,
        'actionPath', offer.action_path
      ) order by offer.display_order, offer.title)
      from public.hotel_loyalty_offers offer
      where offer.organization_id = target_organization_id
    ), '[]'::jsonb),
    'tierNames', coalesce((
      select jsonb_agg(tier.name order by tier.min_lifetime_points)
      from public.hotel_loyalty_tiers tier
      where tier.organization_id = target_organization_id
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_hotel_loyalty_offers_for_manager(uuid) from public, anon;
grant execute on function public.get_hotel_loyalty_offers_for_manager(uuid) to authenticated;

create or replace function public.save_hotel_loyalty_offer(
  target_organization_id uuid,
  target_offer_id uuid,
  target_title text,
  target_description text,
  target_emoji text,
  target_audience text,
  target_min_tier_name text,
  target_valid_until date,
  target_display_order integer,
  target_is_active boolean,
  target_action_path text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  saved_id uuid;
  normalized_tier text := nullif(trim(target_min_tier_name), '');
  normalized_path text := nullif(trim(target_action_path), '');
begin
  if auth.uid() is null or not public.hotel_loyalty_has_manager_access(target_organization_id, auth.uid()) then
    raise exception 'Only this hotel''s finance manager can manage rewards offers';
  end if;
  if nullif(trim(target_title), '') is null or nullif(trim(target_description), '') is null then
    raise exception 'Offer title and description are required';
  end if;
  if target_audience not in ('everyone', 'birthday', 'tier') then
    raise exception 'Offer audience is invalid';
  end if;
  if target_audience = 'tier' then
    if normalized_tier is null or not exists (
      select 1 from public.hotel_loyalty_tiers tier
      where tier.organization_id = target_organization_id and tier.name = normalized_tier
    ) then
      raise exception 'Choose a tier that exists for this hotel';
    end if;
  else
    normalized_tier := null;
  end if;
  if normalized_path is not null and normalized_path not in ('/menu', '/book', '/spa', '/events', '/offers') then
    raise exception 'Offer destination is not available';
  end if;

  if target_offer_id is null then
    insert into public.hotel_loyalty_offers (
      organization_id, title, description, emoji, audience, min_tier_name, valid_until,
      display_order, is_active, action_path
    ) values (
      target_organization_id, trim(target_title), trim(target_description),
      coalesce(nullif(trim(target_emoji), ''), '🎁'), target_audience, normalized_tier, target_valid_until,
      coalesce(target_display_order, 0), target_is_active, normalized_path
    )
    returning id into saved_id;
  else
    update public.hotel_loyalty_offers set
      title = trim(target_title),
      description = trim(target_description),
      emoji = coalesce(nullif(trim(target_emoji), ''), '🎁'),
      audience = target_audience,
      min_tier_name = normalized_tier,
      valid_until = target_valid_until,
      display_order = coalesce(target_display_order, 0),
      is_active = target_is_active,
      action_path = normalized_path,
      updated_at = now()
    where id = target_offer_id and organization_id = target_organization_id
    returning id into saved_id;
    if saved_id is null then
      raise exception 'Offer was not found for this hotel';
    end if;
  end if;

  return saved_id;
end;
$$;

revoke all on function public.save_hotel_loyalty_offer(uuid, uuid, text, text, text, text, text, date, integer, boolean, text) from public, anon;
grant execute on function public.save_hotel_loyalty_offer(uuid, uuid, text, text, text, text, text, date, integer, boolean, text) to authenticated;

create or replace function public.delete_hotel_loyalty_offer(target_organization_id uuid, target_offer_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null or not public.hotel_loyalty_has_manager_access(target_organization_id, auth.uid()) then
    raise exception 'Only this hotel''s finance manager can manage rewards offers';
  end if;
  delete from public.hotel_loyalty_offers
  where id = target_offer_id and organization_id = target_organization_id;
  if not found then
    raise exception 'Offer was not found for this hotel';
  end if;
end;
$$;

revoke all on function public.delete_hotel_loyalty_offer(uuid, uuid) from public, anon;
grant execute on function public.delete_hotel_loyalty_offer(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
