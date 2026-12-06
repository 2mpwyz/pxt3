create table if not exists public.life_journey_podcast_shows (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.life_journey_podcast_shows (slug, name)
values ('life-journey', 'Life Journey Podcast')
on conflict (slug) do update set name = excluded.name;

create table if not exists public.life_journey_show_admins (
  show_id uuid not null references public.life_journey_podcast_shows(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (show_id, user_id)
);

insert into public.life_journey_show_admins (show_id, user_id)
select podcast_show.id, admins.user_id
from public.life_journey_podcast_shows podcast_show
cross join public.platform_admins admins
where podcast_show.slug = 'life-journey'
on conflict do nothing;

create or replace function public.is_life_journey_show_admin(target_show_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
      from public.life_journey_show_admins membership
      join public.life_journey_podcast_shows podcast_show on podcast_show.id = membership.show_id
     where membership.show_id = target_show_id
       and membership.user_id = auth.uid()
       and podcast_show.is_active
  );
$$;

revoke all on function public.is_life_journey_show_admin(uuid) from public, anon;
grant execute on function public.is_life_journey_show_admin(uuid) to authenticated, service_role;

alter table public.life_journey_episodes
  add column if not exists show_id uuid references public.life_journey_podcast_shows(id),
  add column if not exists thumbnail_attachment_id uuid references public.attachments(id) on delete set null;

update public.life_journey_episodes episode
   set show_id = podcast_show.id
  from public.life_journey_podcast_shows podcast_show
 where episode.show_id is null
   and podcast_show.slug = 'life-journey';

alter table public.life_journey_episodes alter column show_id set not null;
create index if not exists life_journey_episodes_show_created_idx
  on public.life_journey_episodes (show_id, created_at desc);

create table if not exists public.life_journey_episode_invitations (
  id uuid primary key default gen_random_uuid(),
  show_id uuid not null references public.life_journey_podcast_shows(id) on delete cascade,
  invitee_email text not null,
  normalized_email text not null,
  invitee_user_id uuid references auth.users(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'failed')),
  invited_by uuid not null references auth.users(id) on delete restrict,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (normalized_email = lower(trim(invitee_email)))
);

create unique index if not exists life_journey_episode_invitations_open_email_idx
  on public.life_journey_episode_invitations (show_id, normalized_email)
  where status in ('pending', 'accepted') and revoked_at is null;

create index if not exists life_journey_episode_invitations_user_idx
  on public.life_journey_episode_invitations (show_id, invitee_user_id)
  where invitee_user_id is not null;

create table if not exists public.life_journey_private_uploads (
  id uuid primary key default gen_random_uuid(),
  show_id uuid not null references public.life_journey_podcast_shows(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  object_key text not null unique,
  original_name text not null,
  file_size bigint not null check (file_size > 0),
  mime_type text not null,
  file_type text not null check (file_type in ('audio', 'video', 'image')),
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')),
  attachment_id uuid references public.attachments(id) on delete set null,
  mux_asset_id text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists life_journey_private_uploads_owner_idx
  on public.life_journey_private_uploads (user_id, created_at desc);

insert into public.life_journey_episode_invitations (
  show_id, invitee_email, normalized_email, invitee_user_id, status, invited_by, expires_at, accepted_at
)
select podcast_show.id, profile.email, lower(trim(profile.email)), profile.user_id, 'accepted', show_admin.user_id, now(), now()
from public.user_profiles profile
join public.life_journey_podcast_shows podcast_show on podcast_show.slug = 'life-journey'
join public.life_journey_show_admins show_admin on show_admin.show_id = podcast_show.id
where profile.role = 'guest'
  and profile.email is not null
  and trim(profile.email) <> ''
on conflict do nothing;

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
      join public.life_journey_episode_invitations invitation
        on invitation.show_id = episode.show_id
       and invitation.invitee_user_id = assignment.guest_user_id
     where assignment.episode_id = target_episode_id
       and assignment.guest_user_id = auth.uid()
       and assignment.revoked_at is null
       and episode.status = 'published'
       and invitation.status = 'accepted'
       and invitation.revoked_at is null
       and lower(trim(invitation.invitee_email)) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

alter table public.life_journey_podcast_shows enable row level security;
alter table public.life_journey_show_admins enable row level security;
alter table public.life_journey_episode_invitations enable row level security;
alter table public.life_journey_private_uploads enable row level security;

revoke all on public.life_journey_podcast_shows, public.life_journey_show_admins, public.life_journey_episode_invitations, public.life_journey_private_uploads from public, anon, authenticated;
grant select on public.life_journey_podcast_shows, public.life_journey_show_admins, public.life_journey_episode_invitations to authenticated;
grant all on public.life_journey_podcast_shows, public.life_journey_show_admins, public.life_journey_episode_invitations, public.life_journey_private_uploads to service_role;

create policy life_journey_shows_member_select
  on public.life_journey_podcast_shows for select to authenticated
  using (public.is_life_journey_show_admin(id));

create policy life_journey_show_admins_self_select
  on public.life_journey_show_admins for select to authenticated
  using (user_id = auth.uid() or public.is_life_journey_show_admin(show_id));

create policy life_journey_invitations_owner_select
  on public.life_journey_episode_invitations for select to authenticated
  using (
    public.is_life_journey_show_admin(show_id)
    or invitee_user_id = auth.uid()
  );

drop policy if exists life_journey_episodes_assigned_guest_select on public.life_journey_episodes;
create policy life_journey_episodes_assigned_guest_select
  on public.life_journey_episodes for select to authenticated
  using (public.is_life_journey_show_admin(show_id) or public.can_access_life_journey_episode(id));

drop policy if exists life_journey_episodes_platform_admin_write on public.life_journey_episodes;
create policy life_journey_episodes_show_admin_write
  on public.life_journey_episodes for all to authenticated
  using (public.is_life_journey_show_admin(show_id))
  with check (public.is_life_journey_show_admin(show_id));

drop policy if exists life_journey_assignments_owner_select on public.life_journey_episode_assignments;
create policy life_journey_assignments_owner_select
  on public.life_journey_episode_assignments for select to authenticated
  using (
    public.can_access_life_journey_episode(episode_id)
    or exists (
      select 1 from public.life_journey_episodes episode
       where episode.id = episode_id
         and public.is_life_journey_show_admin(episode.show_id)
    )
  );

drop policy if exists life_journey_assignments_platform_admin_write on public.life_journey_episode_assignments;
create policy life_journey_assignments_show_admin_write
  on public.life_journey_episode_assignments for all to authenticated
  using (
    exists (
      select 1 from public.life_journey_episodes episode
       where episode.id = episode_id
         and public.is_life_journey_show_admin(episode.show_id)
    )
  )
  with check (
    exists (
      select 1 from public.life_journey_episodes episode
       where episode.id = episode_id
         and public.is_life_journey_show_admin(episode.show_id)
    )
  );

notify pgrst, 'reload schema';
