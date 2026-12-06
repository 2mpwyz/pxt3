create table if not exists public.life_journey_episodes (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text,
  media_type text not null check (media_type in ('audio', 'video')),
  media_attachment_id uuid not null unique references public.attachments(id) on delete restrict,
  thumbnail_url text,
  created_by uuid not null references auth.users(id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  rights_attested_by uuid references auth.users(id) on delete restrict,
  rights_attested_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'published') = (published_at is not null)),
  check ((rights_attested_by is null) = (rights_attested_at is null))
);

create index if not exists life_journey_episodes_created_at_idx
  on public.life_journey_episodes (created_at desc);

create table if not exists public.life_journey_episode_assignments (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid not null references public.life_journey_episodes(id) on delete cascade,
  guest_user_id uuid not null references auth.users(id) on delete cascade,
  assigned_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create unique index if not exists life_journey_episode_assignments_active_unique_idx
  on public.life_journey_episode_assignments (episode_id, guest_user_id)
  where revoked_at is null;

create index if not exists life_journey_episode_assignments_guest_idx
  on public.life_journey_episode_assignments (guest_user_id, episode_id)
  where revoked_at is null;

create table if not exists public.life_journey_episode_playback (
  episode_id uuid primary key references public.life_journey_episodes(id) on delete cascade,
  mux_playback_id text not null unique,
  created_at timestamptz not null default now()
);

alter table public.life_journey_episodes enable row level security;
alter table public.life_journey_episode_assignments enable row level security;
alter table public.life_journey_episode_playback enable row level security;

revoke all on public.life_journey_episodes, public.life_journey_episode_assignments, public.life_journey_episode_playback from public, anon, authenticated;
grant select, insert, update, delete on public.life_journey_episodes, public.life_journey_episode_assignments to authenticated;
grant all on public.life_journey_episodes, public.life_journey_episode_assignments, public.life_journey_episode_playback to service_role;

create or replace function public.can_access_life_journey_episode(target_episode_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
      from public.life_journey_episode_assignments assignment
      join public.life_journey_episodes episode on episode.id = assignment.episode_id
     where assignment.episode_id = target_episode_id
       and assignment.guest_user_id = auth.uid()
       and assignment.revoked_at is null
       and episode.status = 'published'
  );
$$;

revoke all on function public.can_access_life_journey_episode(uuid) from public, anon;
grant execute on function public.can_access_life_journey_episode(uuid) to authenticated, service_role;

drop policy if exists life_journey_episodes_assigned_guest_select on public.life_journey_episodes;
create policy life_journey_episodes_assigned_guest_select
  on public.life_journey_episodes for select to authenticated
  using (public.is_platform_admin() or public.can_access_life_journey_episode(id));

drop policy if exists life_journey_episodes_platform_admin_write on public.life_journey_episodes;
create policy life_journey_episodes_platform_admin_write
  on public.life_journey_episodes for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists life_journey_assignments_owner_select on public.life_journey_episode_assignments;
create policy life_journey_assignments_owner_select
  on public.life_journey_episode_assignments for select to authenticated
  using (public.is_platform_admin() or guest_user_id = auth.uid());

drop policy if exists life_journey_assignments_platform_admin_write on public.life_journey_episode_assignments;
create policy life_journey_assignments_platform_admin_write
  on public.life_journey_episode_assignments for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());
