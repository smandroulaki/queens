-- Queens PWA — Supabase Schema, RLS Lockdown, Leaderboard Views & SECURITY DEFINER RPCs
-- Apply once in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Core Tables
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username ~ '^[a-zA-Z0-9_]{2,20}$'),
  pin_hash text not null check (length(pin_hash) >= 16 and length(pin_hash) <= 128),
  created_at timestamptz not null default now()
);

create unique index if not exists players_username_lower_idx
  on public.players (lower(username));

create table if not exists public.completions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  mode text not null check (mode in ('easy', 'medium', 'hard', 'endless')),
  puzzle_id text not null check (length(puzzle_id) >= 3 and length(puzzle_id) <= 64),
  time_ms integer not null check (time_ms > 0 and time_ms <= 86400000),
  hints_used integer not null default 0 check (hints_used >= 0 and hints_used <= 100),
  completed_at timestamptz not null default now(),
  constraint completions_player_puzzle_unique unique (player_id, puzzle_id)
);

create index if not exists completions_mode_time_idx
  on public.completions (mode, hints_used asc, time_ms asc);

create index if not exists completions_puzzle_time_idx
  on public.completions (puzzle_id, hints_used asc, time_ms asc);

-- 2. Strict Row Level Security & Direct Table Lockdown
-- Clients can NEVER read pin_hash or directly mutate players / completions.
alter table public.players enable row level security;
alter table public.completions enable row level security;

revoke all on public.players from anon, authenticated;
revoke all on public.completions from anon, authenticated;

-- 3. Public Read-Only Leaderboard Views (never expose pin_hash or player UUIDs)
create or replace view public.leaderboard_completions as
select
  p.username,
  c.mode,
  c.puzzle_id,
  c.time_ms,
  c.hints_used,
  c.completed_at
from public.completions c
join public.players p on p.id = c.player_id;

create or replace view public.leaderboard_overall as
select
  p.username,
  count(c.id)::integer as total_solved,
  count(c.id) filter (where c.hints_used = 0)::integer as unassisted_solved,
  count(c.id) filter (where c.mode = 'easy')::integer as easy_solved,
  count(c.id) filter (where c.mode = 'medium')::integer as medium_solved,
  count(c.id) filter (where c.mode = 'hard')::integer as hard_solved,
  count(c.id) filter (where c.mode = 'endless')::integer as endless_solved,
  round(avg(c.time_ms))::integer as avg_time_ms,
  min(c.time_ms)::integer as best_time_ms
from public.players p
left join public.completions c on c.player_id = p.id
group by p.id, p.username
having count(c.id) > 0;

grant select on public.leaderboard_completions to anon, authenticated;
grant select on public.leaderboard_overall to anon, authenticated;

-- 4. SECURITY DEFINER RPC Functions (server-side username + pin_hash verification)

create or replace function public.register_player(
  p_username text,
  p_pin_hash text
)
returns table (
  player_id uuid,
  username text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean text := trim(p_username);
  v_id uuid;
begin
  if v_clean !~ '^[a-zA-Z0-9_]{2,20}$' then
    raise exception 'Username must be 2 to 20 letters, numbers, or underscores.';
  end if;

  if p_pin_hash is null or length(p_pin_hash) < 16 then
    raise exception 'Invalid PIN hash.';
  end if;

  if exists (select 1 from public.players where lower(players.username) = lower(v_clean)) then
    raise exception 'That username is already taken. Try Restore Account if it is yours.';
  end if;

  insert into public.players (username, pin_hash)
  values (v_clean, p_pin_hash)
  returning id into v_id;

  return query select v_id, v_clean;
end;
$$;

create or replace function public.login_player(
  p_username text,
  p_pin_hash text
)
returns table (
  player_id uuid,
  username text,
  completions jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player public.players%rowtype;
  v_completions jsonb;
begin
  select *
  into v_player
  from public.players
  where lower(players.username) = lower(trim(p_username))
    and players.pin_hash = p_pin_hash
  limit 1;

  if not found then
    raise exception 'Invalid username or 4-digit PIN.';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'puzzle_id', c.puzzle_id,
        'mode', c.mode,
        'time_ms', c.time_ms,
        'hints_used', c.hints_used,
        'completed_at', c.completed_at
      )
      order by c.completed_at desc
    ),
    '[]'::jsonb
  )
  into v_completions
  from public.completions c
  where c.player_id = v_player.id;

  return query select v_player.id, v_player.username, v_completions;
end;
$$;

create or replace function public.submit_completion(
  p_username text,
  p_pin_hash text,
  p_mode text,
  p_puzzle_id text,
  p_time_ms integer,
  p_hints_used integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player_id uuid;
begin
  select id
  into v_player_id
  from public.players
  where lower(players.username) = lower(trim(p_username))
    and players.pin_hash = p_pin_hash
  limit 1;

  if v_player_id is null then
    raise exception 'Authentication failed for player.';
  end if;

  if p_mode not in ('easy', 'medium', 'hard', 'endless') then
    raise exception 'Invalid puzzle mode.';
  end if;

  -- Upsert keeping the best unassisted time (0 hints beats assisted; same tier keeps fastest)
  insert into public.completions (player_id, mode, puzzle_id, time_ms, hints_used, completed_at)
  values (v_player_id, p_mode, p_puzzle_id, greatest(100, p_time_ms), greatest(0, p_hints_used), now())
  on conflict (player_id, puzzle_id)
  do update set
    time_ms = case
      when public.completions.hints_used > 0 and excluded.hints_used = 0 then excluded.time_ms
      when public.completions.hints_used = 0 and excluded.hints_used > 0 then public.completions.time_ms
      else least(public.completions.time_ms, excluded.time_ms)
    end,
    hints_used = case
      when public.completions.hints_used > 0 and excluded.hints_used = 0 then 0
      when public.completions.hints_used = 0 and excluded.hints_used > 0 then 0
      when excluded.time_ms < public.completions.time_ms then excluded.hints_used
      else public.completions.hints_used
    end,
    completed_at = case
      when (public.completions.hints_used > 0 and excluded.hints_used = 0)
        or (public.completions.hints_used = excluded.hints_used and excluded.time_ms < public.completions.time_ms)
      then now()
      else public.completions.completed_at
    end;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.ping_keepalive()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'ok', true,
    'players', (select count(*) from public.players),
    'ts', now()
  );
$$;

grant execute on function public.register_player(text, text) to anon, authenticated;
grant execute on function public.login_player(text, text) to anon, authenticated;
grant execute on function public.submit_completion(text, text, text, text, integer, integer) to anon, authenticated;
grant execute on function public.ping_keepalive() to anon, authenticated;
