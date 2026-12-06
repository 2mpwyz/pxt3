create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
volatile
set search_path = public
as $$
declare
  requested_role text;
  requested_books_currency text;
  requested_first_name text;
  requested_last_name text;
  requested_avatar text;
  full_name text;
begin
  requested_role := case
    when new.raw_user_meta_data ->> 'role' in ('guest', 'manager', 'worker')
    then new.raw_user_meta_data ->> 'role'
    else 'guest'
  end;
  requested_books_currency := case
    when new.raw_user_meta_data ->> 'books_base_currency' in ('UGX', 'USD', 'EUR', 'GBP', 'KES', 'TZS', 'RWF')
    then new.raw_user_meta_data ->> 'books_base_currency'
    else null
  end;

  full_name := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');
  requested_first_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'given_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''),
    nullif(split_part(full_name, ' ', 1), ''),
    ''
  );
  requested_last_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'family_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'last_name'), ''),
    nullif(trim(substring(full_name from '^\S+\s+(.*)$')), ''),
    ''
  );
  requested_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), '')
  );

  insert into public.user_profiles (
    user_id, email, role, first_name, last_name, profile_picture, phone, service_type,
    service_category, menu_access_role, menu_access_approved, books_base_currency
  ) values (
    new.id,
    coalesce(new.email, ''),
    requested_role,
    requested_first_name,
    requested_last_name,
    requested_avatar,
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'service_type', ''),
    nullif(new.raw_user_meta_data ->> 'service_category', ''),
    coalesce(new.raw_user_meta_data ->> 'menu_access_role', 'none'),
    false,
    case when requested_role = 'worker' then requested_books_currency end
  )
  on conflict (user_id) do update set
    email = excluded.email,
    first_name = case
      when public.user_profiles.first_name is null or public.user_profiles.first_name = ''
      then excluded.first_name else public.user_profiles.first_name end,
    last_name = case
      when public.user_profiles.last_name is null or public.user_profiles.last_name = ''
      then excluded.last_name else public.user_profiles.last_name end,
    profile_picture = case
      when public.user_profiles.profile_picture is null or public.user_profiles.profile_picture = ''
      then excluded.profile_picture else public.user_profiles.profile_picture end,
    phone = coalesce(public.user_profiles.phone, excluded.phone),
    role = case
      when public.user_profiles.role = 'guest' and excluded.role <> 'guest'
      then excluded.role else public.user_profiles.role end,
    service_type = coalesce(public.user_profiles.service_type, excluded.service_type),
    service_category = coalesce(public.user_profiles.service_category, excluded.service_category),
    menu_access_role = coalesce(public.user_profiles.menu_access_role, excluded.menu_access_role),
    books_base_currency = coalesce(public.user_profiles.books_base_currency, excluded.books_base_currency);

  return new;
end;
$$;

notify pgrst, 'reload schema';
