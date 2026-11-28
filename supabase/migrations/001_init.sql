-- Community Peace League — initial schema, security, and match-control functions
-- Apply in the Supabase SQL editor or via the CLI: supabase db push

begin;

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('SUPER_ADMIN', 'ADMIN', 'MATCH_OFFICIAL', 'PUBLIC');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.competition_status as enum ('DRAFT', 'ACTIVE', 'COMPLETED', 'ARCHIVED');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.competition_format as enum ('LEAGUE', 'GROUPS', 'KNOCKOUT', 'MIXED');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.fixture_status as enum (
    'SCHEDULED', 'LIVE', 'HALF_TIME', 'PAUSED', 'COMPLETED', 'POSTPONED', 'CANCELLED'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.match_event_type as enum (
    'GOAL', 'OWN_GOAL', 'YELLOW_CARD', 'RED_CARD', 'SUBSTITUTION', 'PERIOD'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.match_period as enum ('FIRST_HALF', 'SECOND_HALF');
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Updated-at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text,
  role public.user_role not null default 'PUBLIC',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  season text not null,
  start_date date,
  end_date date,
  points_win integer not null default 3,
  points_draw integer not null default 1,
  points_loss integer not null default 0,
  format public.competition_format not null default 'LEAGUE',
  status public.competition_status not null default 'DRAFT',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint competitions_dates_chk check (end_date is null or start_date is null or end_date >= start_date)
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  short_name text,
  logo_url text,
  description text,
  coach_name text,
  coach_contact text,
  manager_name text,
  manager_contact text,
  home_venue text,
  founded_year integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competition_teams (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (competition_id, team_id)
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references public.teams (id) on delete set null,
  full_name text not null,
  photo_url text,
  jersey_number integer,
  position text,
  date_of_birth date,
  nationality text,
  biography text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint players_jersey_range_chk check (jersey_number is null or (jersey_number >= 1 and jersey_number <= 99))
);

create unique index if not exists players_unique_jersey_per_team
  on public.players (team_id, jersey_number)
  where team_id is not null and jersey_number is not null and is_active = true;

create table if not exists public.player_transfers (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  from_team_id uuid references public.teams (id) on delete set null,
  to_team_id uuid references public.teams (id) on delete set null,
  notes text,
  transferred_at timestamptz not null default now(),
  created_by uuid references public.profiles (id) on delete set null
);

create table if not exists public.fixtures (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete restrict,
  home_team_id uuid not null references public.teams (id) on delete restrict,
  away_team_id uuid not null references public.teams (id) on delete restrict,
  match_date date not null,
  kickoff_time time,
  venue text,
  round_name text,
  status public.fixture_status not null default 'SCHEDULED',
  home_score integer not null default 0,
  away_score integer not null default 0,
  current_minute integer not null default 0,
  period public.match_period,
  started_at timestamptz,
  ended_at timestamptz,
  is_published boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fixtures_distinct_teams_chk check (home_team_id <> away_team_id),
  constraint fixtures_scores_chk check (home_score >= 0 and away_score >= 0),
  constraint fixtures_minute_chk check (current_minute >= 0 and current_minute <= 130)
);

create table if not exists public.match_events (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures (id) on delete cascade,
  event_type public.match_event_type not null,
  team_id uuid references public.teams (id) on delete set null,
  player_id uuid references public.players (id) on delete set null,
  related_player_id uuid references public.players (id) on delete set null,
  minute integer not null default 0,
  extra_minute integer,
  is_corrected boolean not null default false,
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint match_events_minute_chk check (minute >= 0 and minute <= 130)
);

create table if not exists public.match_officials (
  id uuid primary key default gen_random_uuid(),
  fixture_id uuid not null references public.fixtures (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  assigned_at timestamptz not null default now(),
  unique (fixture_id, profile_id)
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists idx_players_team on public.players (team_id);
create index if not exists idx_fixtures_competition on public.fixtures (competition_id);
create index if not exists idx_fixtures_status on public.fixtures (status);
create index if not exists idx_fixtures_date on public.fixtures (match_date, kickoff_time);
create index if not exists idx_fixtures_home on public.fixtures (home_team_id);
create index if not exists idx_fixtures_away on public.fixtures (away_team_id);
create index if not exists idx_match_events_fixture on public.match_events (fixture_id, created_at);
create index if not exists idx_match_events_player on public.match_events (player_id);
create index if not exists idx_match_officials_profile on public.match_officials (profile_id);
create index if not exists idx_activity_logs_created on public.activity_logs (created_at desc);
create index if not exists idx_competition_teams_team on public.competition_teams (team_id);

-- ---------------------------------------------------------------------------
-- Triggers: updated_at
-- ---------------------------------------------------------------------------
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_competitions_updated on public.competitions;
create trigger trg_competitions_updated before update on public.competitions
  for each row execute function public.set_updated_at();

drop trigger if exists trg_teams_updated on public.teams;
create trigger trg_teams_updated before update on public.teams
  for each row execute function public.set_updated_at();

drop trigger if exists trg_players_updated on public.players;
create trigger trg_players_updated before update on public.players
  for each row execute function public.set_updated_at();

drop trigger if exists trg_fixtures_updated on public.fixtures;
create trigger trg_fixtures_updated before update on public.fixtures
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auth: create profile on signup
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), ''),
    new.email,
    'PUBLIC'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Role helpers
-- ---------------------------------------------------------------------------
create or replace function public.current_profile_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and is_active = true
      and role in ('SUPER_ADMIN', 'ADMIN', 'MATCH_OFFICIAL')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and is_active = true
      and role in ('SUPER_ADMIN', 'ADMIN')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and is_active = true
      and role = 'SUPER_ADMIN'
  );
$$;

create or replace function public.can_control_fixture(p_fixture_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_admin()
    or exists (
      select 1
      from public.match_officials mo
      join public.profiles p on p.id = mo.profile_id
      where mo.fixture_id = p_fixture_id
        and mo.profile_id = auth.uid()
        and p.is_active = true
        and p.role = 'MATCH_OFFICIAL'
    );
$$;

-- ---------------------------------------------------------------------------
-- Activity logging
-- ---------------------------------------------------------------------------
create or replace function public.log_activity(
  p_action text,
  p_entity_type text,
  p_entity_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.activity_logs (actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, coalesce(p_metadata, '{}'::jsonb));
end;
$$;

-- ---------------------------------------------------------------------------
-- Score recalculation from events (source of truth)
-- ---------------------------------------------------------------------------
create or replace function public.recalculate_fixture_score(p_fixture_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_home uuid;
  v_away uuid;
  v_home_score integer := 0;
  v_away_score integer := 0;
begin
  select home_team_id, away_team_id into v_home, v_away
  from public.fixtures
  where id = p_fixture_id;

  if v_home is null then
    raise exception 'Fixture not found';
  end if;

  select
    count(*) filter (
      where (event_type = 'GOAL' and team_id = v_home)
         or (event_type = 'OWN_GOAL' and team_id = v_away)
    ),
    count(*) filter (
      where (event_type = 'GOAL' and team_id = v_away)
         or (event_type = 'OWN_GOAL' and team_id = v_home)
    )
  into v_home_score, v_away_score
  from public.match_events
  where fixture_id = p_fixture_id
    and event_type in ('GOAL', 'OWN_GOAL');

  update public.fixtures
  set home_score = v_home_score,
      away_score = v_away_score
  where id = p_fixture_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Scheduling conflict check
-- ---------------------------------------------------------------------------
create or replace function public.fixture_has_conflict(
  p_team_id uuid,
  p_match_date date,
  p_kickoff_time time,
  p_exclude_id uuid default null
)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.fixtures f
    where f.status not in ('CANCELLED', 'COMPLETED')
      and (f.home_team_id = p_team_id or f.away_team_id = p_team_id)
      and f.match_date = p_match_date
      and (p_exclude_id is null or f.id <> p_exclude_id)
      and (
        p_kickoff_time is null
        or f.kickoff_time is null
        or abs(extract(epoch from (f.kickoff_time - p_kickoff_time))) < 7200
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- Team delete guard
-- ---------------------------------------------------------------------------
create or replace function public.delete_team_safe(p_team_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_players integer;
  v_fixtures integer;
begin
  if not public.is_admin() then
    raise exception 'Not authorised';
  end if;

  select count(*) into v_players from public.players where team_id = p_team_id;
  select count(*) into v_fixtures
  from public.fixtures
  where home_team_id = p_team_id or away_team_id = p_team_id;

  if v_players > 0 or v_fixtures > 0 then
    return jsonb_build_object(
      'deleted', false,
      'players', v_players,
      'fixtures', v_fixtures,
      'message', 'Team has associated players or fixtures and cannot be deleted. Deactivate it instead.'
    );
  end if;

  delete from public.competition_teams where team_id = p_team_id;
  delete from public.teams where id = p_team_id;
  perform public.log_activity('TEAM_DELETED', 'team', p_team_id, '{}'::jsonb);

  return jsonb_build_object('deleted', true, 'players', 0, 'fixtures', 0);
end;
$$;

-- ---------------------------------------------------------------------------
-- Match control RPCs
-- ---------------------------------------------------------------------------
create or replace function public.start_match(p_fixture_id uuid)
returns public.fixtures
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.fixtures;
begin
  if not public.can_control_fixture(p_fixture_id) then
    raise exception 'Not authorised to control this match';
  end if;

  update public.fixtures
  set status = 'LIVE',
      started_at = coalesce(started_at, now()),
      period = coalesce(period, 'FIRST_HALF'),
      current_minute = case when current_minute = 0 then 1 else current_minute end,
      is_published = true
  where id = p_fixture_id
    and status in ('SCHEDULED', 'PAUSED', 'POSTPONED')
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Match cannot be started from its current status';
  end if;

  perform public.log_activity('MATCH_STARTED', 'fixture', p_fixture_id, '{}'::jsonb);
  return v_row;
end;
$$;

create or replace function public.pause_match(p_fixture_id uuid)
returns public.fixtures
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.fixtures;
begin
  if not public.can_control_fixture(p_fixture_id) then
    raise exception 'Not authorised to control this match';
  end if;

  update public.fixtures
  set status = 'PAUSED'
  where id = p_fixture_id and status = 'LIVE'
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Only live matches can be paused';
  end if;

  perform public.log_activity('MATCH_PAUSED', 'fixture', p_fixture_id, '{}'::jsonb);
  return v_row;
end;
$$;

create or replace function public.resume_match(p_fixture_id uuid)
returns public.fixtures
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.fixtures;
begin
  if not public.can_control_fixture(p_fixture_id) then
    raise exception 'Not authorised to control this match';
  end if;

  update public.fixtures
  set status = 'LIVE'
  where id = p_fixture_id and status = 'PAUSED'
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Only paused matches can be resumed';
  end if;

  perform public.log_activity('MATCH_RESUMED', 'fixture', p_fixture_id, '{}'::jsonb);
  return v_row;
end;
$$;

create or replace function public.set_half_time(p_fixture_id uuid)
returns public.fixtures
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.fixtures;
begin
  if not public.can_control_fixture(p_fixture_id) then
    raise exception 'Not authorised to control this match';
  end if;

  update public.fixtures
  set status = 'HALF_TIME',
      period = 'FIRST_HALF',
      current_minute = greatest(current_minute, 45)
  where id = p_fixture_id and status in ('LIVE', 'PAUSED')
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Half-time can only be recorded during a live or paused match';
  end if;

  insert into public.match_events (fixture_id, event_type, minute, notes, created_by)
  values (p_fixture_id, 'PERIOD', 45, 'HALF_TIME', auth.uid());

  perform public.log_activity('MATCH_HALF_TIME', 'fixture', p_fixture_id, '{}'::jsonb);
  return v_row;
end;
$$;

create or replace function public.start_second_half(p_fixture_id uuid)
returns public.fixtures
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.fixtures;
begin
  if not public.can_control_fixture(p_fixture_id) then
    raise exception 'Not authorised to control this match';
  end if;

  update public.fixtures
  set status = 'LIVE',
      period = 'SECOND_HALF',
      current_minute = greatest(current_minute, 46)
  where id = p_fixture_id and status = 'HALF_TIME'
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Second half can only start from half-time';
  end if;

  insert into public.match_events (fixture_id, event_type, minute, notes, created_by)
  values (p_fixture_id, 'PERIOD', 46, 'SECOND_HALF', auth.uid());

  perform public.log_activity('MATCH_SECOND_HALF', 'fixture', p_fixture_id, '{}'::jsonb);
  return v_row;
end;
$$;

create or replace function public.set_match_minute(p_fixture_id uuid, p_minute integer)
returns public.fixtures
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.fixtures;
begin
  if not public.can_control_fixture(p_fixture_id) then
    raise exception 'Not authorised to control this match';
  end if;

  if p_minute < 0 or p_minute > 130 then
    raise exception 'Invalid match minute';
  end if;

  update public.fixtures
  set current_minute = p_minute
  where id = p_fixture_id and status in ('LIVE', 'PAUSED', 'HALF_TIME')
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Minute can only be updated on an in-progress match';
  end if;

  return v_row;
end;
$$;

create or replace function public.complete_match(p_fixture_id uuid)
returns public.fixtures
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.fixtures;
begin
  if not public.can_control_fixture(p_fixture_id) then
    raise exception 'Not authorised to control this match';
  end if;

  perform public.recalculate_fixture_score(p_fixture_id);

  update public.fixtures
  set status = 'COMPLETED',
      ended_at = now(),
      current_minute = greatest(current_minute, 90)
  where id = p_fixture_id
    and status in ('LIVE', 'PAUSED', 'HALF_TIME')
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Match cannot be completed from its current status';
  end if;

  perform public.log_activity(
    'MATCH_COMPLETED',
    'fixture',
    p_fixture_id,
    jsonb_build_object('home_score', v_row.home_score, 'away_score', v_row.away_score)
  );
  return v_row;
end;
$$;

create or replace function public.cancel_fixture(p_fixture_id uuid)
returns public.fixtures
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.fixtures;
begin
  if not public.is_admin() then
    raise exception 'Not authorised';
  end if;

  update public.fixtures
  set status = 'CANCELLED'
  where id = p_fixture_id
    and status in ('SCHEDULED', 'POSTPONED')
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Only scheduled or postponed fixtures can be cancelled';
  end if;

  perform public.log_activity('FIXTURE_CANCELLED', 'fixture', p_fixture_id, '{}'::jsonb);
  return v_row;
end;
$$;

create or replace function public.postpone_fixture(p_fixture_id uuid)
returns public.fixtures
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.fixtures;
begin
  if not public.is_admin() then
    raise exception 'Not authorised';
  end if;

  update public.fixtures
  set status = 'POSTPONED'
  where id = p_fixture_id
    and status in ('SCHEDULED', 'PAUSED')
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Fixture cannot be postponed from its current status';
  end if;

  perform public.log_activity('FIXTURE_POSTPONED', 'fixture', p_fixture_id, '{}'::jsonb);
  return v_row;
end;
$$;

create or replace function public.record_match_event(
  p_fixture_id uuid,
  p_event_type public.match_event_type,
  p_team_id uuid default null,
  p_player_id uuid default null,
  p_related_player_id uuid default null,
  p_minute integer default 0,
  p_extra_minute integer default null,
  p_notes text default null
)
returns public.match_events
language plpgsql
security definer
set search_path = public
as $$
declare
  v_fixture public.fixtures;
  v_event public.match_events;
begin
  if not public.can_control_fixture(p_fixture_id) then
    raise exception 'Not authorised to control this match';
  end if;

  select * into v_fixture from public.fixtures where id = p_fixture_id;
  if v_fixture.id is null then
    raise exception 'Fixture not found';
  end if;

  if v_fixture.status not in ('LIVE', 'PAUSED', 'HALF_TIME') then
    raise exception 'Events can only be recorded on an in-progress match';
  end if;

  if p_event_type in ('GOAL', 'OWN_GOAL', 'YELLOW_CARD', 'RED_CARD', 'SUBSTITUTION') then
    if p_team_id is null or (p_team_id <> v_fixture.home_team_id and p_team_id <> v_fixture.away_team_id) then
      raise exception 'Event team must be one of the two fixture teams';
    end if;
  end if;

  if p_event_type = 'SUBSTITUTION' and p_related_player_id is null then
    raise exception 'Substitutions require the player coming on';
  end if;

  insert into public.match_events (
    fixture_id, event_type, team_id, player_id, related_player_id,
    minute, extra_minute, notes, created_by
  )
  values (
    p_fixture_id, p_event_type, p_team_id, p_player_id, p_related_player_id,
    coalesce(p_minute, v_fixture.current_minute), p_extra_minute, p_notes, auth.uid()
  )
  returning * into v_event;

  if p_event_type in ('GOAL', 'OWN_GOAL') then
    perform public.recalculate_fixture_score(p_fixture_id);
  end if;

  perform public.log_activity(
    case p_event_type
      when 'GOAL' then 'GOAL_RECORDED'
      when 'OWN_GOAL' then 'OWN_GOAL_RECORDED'
      else 'MATCH_EVENT_RECORDED'
    end,
    'match_event',
    v_event.id,
    jsonb_build_object('fixture_id', p_fixture_id, 'type', p_event_type, 'minute', v_event.minute)
  );

  return v_event;
end;
$$;

create or replace function public.delete_match_event(p_event_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.match_events;
begin
  select * into v_event from public.match_events where id = p_event_id;
  if v_event.id is null then
    raise exception 'Event not found';
  end if;

  if not public.can_control_fixture(v_event.fixture_id) then
    raise exception 'Not authorised to control this match';
  end if;

  delete from public.match_events where id = p_event_id;

  if v_event.event_type in ('GOAL', 'OWN_GOAL') then
    perform public.recalculate_fixture_score(v_event.fixture_id);
  end if;

  perform public.log_activity(
    'MATCH_EVENT_DELETED',
    'match_event',
    p_event_id,
    jsonb_build_object('fixture_id', v_event.fixture_id, 'type', v_event.event_type)
  );
end;
$$;

create or replace function public.correct_match_event(
  p_event_id uuid,
  p_team_id uuid default null,
  p_player_id uuid default null,
  p_related_player_id uuid default null,
  p_minute integer default null,
  p_notes text default null
)
returns public.match_events
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.match_events;
begin
  select * into v_event from public.match_events where id = p_event_id;
  if v_event.id is null then
    raise exception 'Event not found';
  end if;

  if not public.can_control_fixture(v_event.fixture_id) then
    raise exception 'Not authorised to control this match';
  end if;

  update public.match_events
  set team_id = coalesce(p_team_id, team_id),
      player_id = coalesce(p_player_id, player_id),
      related_player_id = coalesce(p_related_player_id, related_player_id),
      minute = coalesce(p_minute, minute),
      notes = coalesce(p_notes, notes),
      is_corrected = true
  where id = p_event_id
  returning * into v_event;

  if v_event.event_type in ('GOAL', 'OWN_GOAL') then
    perform public.recalculate_fixture_score(v_event.fixture_id);
  end if;

  perform public.log_activity('MATCH_EVENT_CORRECTED', 'match_event', p_event_id, '{}'::jsonb);
  return v_event;
end;
$$;

-- ---------------------------------------------------------------------------
-- Transfer player
-- ---------------------------------------------------------------------------
create or replace function public.transfer_player(
  p_player_id uuid,
  p_to_team_id uuid,
  p_jersey_number integer default null,
  p_notes text default null
)
returns public.players
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player public.players;
  v_from uuid;
begin
  if not public.is_admin() then
    raise exception 'Not authorised';
  end if;

  select * into v_player from public.players where id = p_player_id for update;
  if v_player.id is null then
    raise exception 'Player not found';
  end if;

  v_from := v_player.team_id;

  update public.players
  set team_id = p_to_team_id,
      jersey_number = p_jersey_number
  where id = p_player_id
  returning * into v_player;

  insert into public.player_transfers (player_id, from_team_id, to_team_id, notes, created_by)
  values (p_player_id, v_from, p_to_team_id, p_notes, auth.uid());

  perform public.log_activity(
    'PLAYER_TRANSFERRED',
    'player',
    p_player_id,
    jsonb_build_object('from_team_id', v_from, 'to_team_id', p_to_team_id)
  );

  return v_player;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin overview (real counts)
-- ---------------------------------------------------------------------------
create or replace function public.admin_overview_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'Not authorised';
  end if;

  return jsonb_build_object(
    'teams', (select count(*) from public.teams),
    'players', (select count(*) from public.players),
    'fixtures', (select count(*) from public.fixtures),
    'completed', (select count(*) from public.fixtures where status = 'COMPLETED'),
    'live', (select count(*) from public.fixtures where status in ('LIVE', 'HALF_TIME', 'PAUSED')),
    'upcoming', (select count(*) from public.fixtures where status = 'SCHEDULED')
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Standings (derived, not stored)
-- ---------------------------------------------------------------------------
create or replace view public.league_standings as
select
  c.id as competition_id,
  t.id as team_id,
  t.name as team_name,
  t.short_name,
  t.logo_url,
  count(f.id) as played,
  count(*) filter (
    where (f.home_team_id = t.id and f.home_score > f.away_score)
       or (f.away_team_id = t.id and f.away_score > f.home_score)
  ) as won,
  count(*) filter (where f.home_score = f.away_score) as drawn,
  count(*) filter (
    where (f.home_team_id = t.id and f.home_score < f.away_score)
       or (f.away_team_id = t.id and f.away_score < f.home_score)
  ) as lost,
  coalesce(sum(case when f.home_team_id = t.id then f.home_score else f.away_score end), 0) as goals_for,
  coalesce(sum(case when f.home_team_id = t.id then f.away_score else f.home_score end), 0) as goals_against,
  coalesce(sum(case when f.home_team_id = t.id then f.home_score else f.away_score end), 0)
    - coalesce(sum(case when f.home_team_id = t.id then f.away_score else f.home_score end), 0) as goal_difference,
  coalesce(sum(
    case
      when (f.home_team_id = t.id and f.home_score > f.away_score)
        or (f.away_team_id = t.id and f.away_score > f.home_score)
        then c.points_win
      when f.home_score = f.away_score then c.points_draw
      else c.points_loss
    end
  ), 0) as points
from public.competitions c
join public.competition_teams ct on ct.competition_id = c.id
join public.teams t on t.id = ct.team_id
left join public.fixtures f
  on f.competition_id = c.id
 and f.status = 'COMPLETED'
 and (f.home_team_id = t.id or f.away_team_id = t.id)
group by c.id, t.id, t.name, t.short_name, t.logo_url, c.points_win, c.points_draw, c.points_loss;

create or replace view public.player_statistics as
select
  p.id as player_id,
  p.full_name,
  p.photo_url,
  p.jersey_number,
  p.position,
  p.team_id,
  t.name as team_name,
  t.logo_url as team_logo_url,
  count(*) filter (
    where e.event_type = 'GOAL'
      and f.status in ('LIVE', 'HALF_TIME', 'PAUSED', 'COMPLETED')
  ) as goals,
  count(*) filter (
    where e.event_type = 'OWN_GOAL'
      and f.status in ('LIVE', 'HALF_TIME', 'PAUSED', 'COMPLETED')
  ) as own_goals,
  count(*) filter (
    where e.event_type = 'YELLOW_CARD'
      and f.status in ('LIVE', 'HALF_TIME', 'PAUSED', 'COMPLETED')
  ) as yellow_cards,
  count(*) filter (
    where e.event_type = 'RED_CARD'
      and f.status in ('LIVE', 'HALF_TIME', 'PAUSED', 'COMPLETED')
  ) as red_cards,
  count(distinct e.fixture_id) filter (
    where f.status in ('LIVE', 'HALF_TIME', 'PAUSED', 'COMPLETED')
      and e.event_type in ('GOAL', 'OWN_GOAL', 'YELLOW_CARD', 'RED_CARD', 'SUBSTITUTION')
  ) as appearances
from public.players p
left join public.teams t on t.id = p.team_id
left join public.match_events e on e.player_id = p.id or e.related_player_id = p.id
left join public.fixtures f on f.id = e.fixture_id
group by p.id, p.full_name, p.photo_url, p.jersey_number, p.position, p.team_id, t.name, t.logo_url;

-- ---------------------------------------------------------------------------
-- Profile role management (SUPER_ADMIN only)
-- ---------------------------------------------------------------------------
create or replace function public.set_profile_role(
  p_profile_id uuid,
  p_role public.user_role,
  p_is_active boolean default true
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.profiles;
begin
  if not public.is_super_admin() then
    raise exception 'Only a super administrator can manage users';
  end if;

  if p_profile_id = auth.uid() and p_role <> 'SUPER_ADMIN' then
    raise exception 'You cannot remove your own super administrator role';
  end if;

  update public.profiles
  set role = p_role,
      is_active = p_is_active
  where id = p_profile_id
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Profile not found';
  end if;

  perform public.log_activity(
    'USER_ROLE_UPDATED',
    'profile',
    p_profile_id,
    jsonb_build_object('role', p_role, 'is_active', p_is_active)
  );

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.competitions enable row level security;
alter table public.teams enable row level security;
alter table public.competition_teams enable row level security;
alter table public.players enable row level security;
alter table public.player_transfers enable row level security;
alter table public.fixtures enable row level security;
alter table public.match_events enable row level security;
alter table public.match_officials enable row level security;
alter table public.activity_logs enable row level security;

-- Profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select using (
    auth.uid() = id
    or public.is_staff()
  );

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles p where p.id = auth.uid()));

-- Competitions
drop policy if exists competitions_public_read on public.competitions;
create policy competitions_public_read on public.competitions
  for select using (is_published = true or public.is_staff());

drop policy if exists competitions_admin_write on public.competitions;
create policy competitions_admin_write on public.competitions
  for all using (public.is_admin())
  with check (public.is_admin());

-- Teams
drop policy if exists teams_public_read on public.teams;
create policy teams_public_read on public.teams
  for select using (is_active = true or public.is_staff());

drop policy if exists teams_admin_write on public.teams;
create policy teams_admin_write on public.teams
  for all using (public.is_admin())
  with check (public.is_admin());

-- Competition teams
drop policy if exists competition_teams_public_read on public.competition_teams;
create policy competition_teams_public_read on public.competition_teams
  for select using (
    exists (select 1 from public.competitions c where c.id = competition_id and (c.is_published or public.is_staff()))
  );

drop policy if exists competition_teams_admin_write on public.competition_teams;
create policy competition_teams_admin_write on public.competition_teams
  for all using (public.is_admin())
  with check (public.is_admin());

-- Players
drop policy if exists players_public_read on public.players;
create policy players_public_read on public.players
  for select using (is_active = true or public.is_staff());

drop policy if exists players_admin_write on public.players;
create policy players_admin_write on public.players
  for all using (public.is_admin())
  with check (public.is_admin());

-- Transfers
drop policy if exists transfers_staff_read on public.player_transfers;
create policy transfers_staff_read on public.player_transfers
  for select using (public.is_staff());

drop policy if exists transfers_admin_write on public.player_transfers;
create policy transfers_admin_write on public.player_transfers
  for all using (public.is_admin())
  with check (public.is_admin());

-- Fixtures
drop policy if exists fixtures_public_read on public.fixtures;
create policy fixtures_public_read on public.fixtures
  for select using (is_published = true or public.is_staff());

drop policy if exists fixtures_admin_write on public.fixtures;
create policy fixtures_admin_write on public.fixtures
  for all using (public.is_admin())
  with check (public.is_admin());

-- Match events
drop policy if exists match_events_public_read on public.match_events;
create policy match_events_public_read on public.match_events
  for select using (
    exists (
      select 1 from public.fixtures f
      where f.id = fixture_id and (f.is_published = true or public.is_staff())
    )
  );

-- Officials
drop policy if exists match_officials_read on public.match_officials;
create policy match_officials_read on public.match_officials
  for select using (public.is_staff() or profile_id = auth.uid());

drop policy if exists match_officials_admin_write on public.match_officials;
create policy match_officials_admin_write on public.match_officials
  for all using (public.is_admin())
  with check (public.is_admin());

-- Activity
drop policy if exists activity_staff_read on public.activity_logs;
create policy activity_staff_read on public.activity_logs
  for select using (public.is_staff());

-- Views: grant select to anon/authenticated
grant usage on schema public to anon, authenticated;
grant select on public.league_standings to anon, authenticated;
grant select on public.player_statistics to anon, authenticated;
grant select on public.profiles, public.competitions, public.teams, public.competition_teams,
  public.players, public.fixtures, public.match_events, public.match_officials, public.activity_logs,
  public.player_transfers to anon, authenticated;

grant insert, update, delete on public.competitions, public.teams, public.competition_teams,
  public.players, public.fixtures, public.match_officials, public.player_transfers to authenticated;

grant execute on function public.start_match(uuid) to authenticated;
grant execute on function public.pause_match(uuid) to authenticated;
grant execute on function public.resume_match(uuid) to authenticated;
grant execute on function public.set_half_time(uuid) to authenticated;
grant execute on function public.start_second_half(uuid) to authenticated;
grant execute on function public.set_match_minute(uuid, integer) to authenticated;
grant execute on function public.complete_match(uuid) to authenticated;
grant execute on function public.cancel_fixture(uuid) to authenticated;
grant execute on function public.postpone_fixture(uuid) to authenticated;
grant execute on function public.record_match_event(uuid, public.match_event_type, uuid, uuid, uuid, integer, integer, text) to authenticated;
grant execute on function public.delete_match_event(uuid) to authenticated;
grant execute on function public.correct_match_event(uuid, uuid, uuid, uuid, integer, text) to authenticated;
grant execute on function public.transfer_player(uuid, uuid, integer, text) to authenticated;
grant execute on function public.delete_team_safe(uuid) to authenticated;
grant execute on function public.admin_overview_stats() to authenticated;
grant execute on function public.set_profile_role(uuid, public.user_role, boolean) to authenticated;
grant execute on function public.fixture_has_conflict(uuid, date, time, uuid) to authenticated, anon;
grant execute on function public.log_activity(text, text, uuid, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.fixtures;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.match_events;
exception when duplicate_object then null;
end $$;

commit;
