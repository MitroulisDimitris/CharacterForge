-- The board, the rest of the plan (2026-12-10, docs/maps-in-sessions.md; user: "do them all"). Safe to run more than
-- once; no drops (policies are made only when missing). Run after 20261210_board_turns.sql.
-- 1. Sight: per map, lighting (bright / dim / dark) and whether players see only what their tokens see (walls = the
--    map's blocking squares, already a column). Tokens may carry a light (bright radius, feet) and have darkvision (feet).
-- 2. More than one map shown to players at once (the party splits up): `shown` on each map, beside the main one.
-- 3. Players mark their own areas (their spell's template): they add, change and remove their own, never the DM's.
-- 4. Drawing on the board during play: everyone draws; players remove their own lines, the DM any.

-- 1
alter table public.session_maps add column if not exists lighting text not null default 'bright' check (lighting in ('bright', 'dim', 'dark'));
alter table public.session_maps add column if not exists vision boolean not null default false;
alter table public.session_tokens add column if not exists light integer check (light is null or light between 0 and 300);
alter table public.session_tokens add column if not exists sight integer check (sight is null or sight between 0 and 300);

-- 2
alter table public.session_maps add column if not exists shown boolean not null default false;

-- 3
alter table public.session_areas add column if not exists created_by uuid default auth.uid() references auth.users(id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_areas' and policyname = 'players add their own') then
    create policy "players add their own" on public.session_areas for insert to authenticated
      with check (public.is_session_member(session_id) and created_by = (select auth.uid()) and not hidden);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_areas' and policyname = 'players change their own') then
    create policy "players change their own" on public.session_areas for update to authenticated
      using (created_by = (select auth.uid()) and public.is_session_member(session_id))
      with check (created_by = (select auth.uid()) and public.is_session_member(session_id) and not hidden);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_areas' and policyname = 'players remove their own') then
    create policy "players remove their own" on public.session_areas for delete to authenticated
      using (created_by = (select auth.uid()) and public.is_session_member(session_id));
  end if;
end $$;

-- 4
create table if not exists public.session_drawings (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  map_id uuid not null references public.session_maps(id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  -- [[x, y], …] in squares
  points jsonb not null check (jsonb_typeof(points) = 'array' and pg_column_size(points) <= 40000),
  color text not null default 'red' check (char_length(color) <= 20),
  created_at timestamptz not null default now()
);
create index if not exists session_drawings_session_idx on public.session_drawings(session_id);
alter table public.session_drawings enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_drawings' and policyname = 'host or member reads') then
    create policy "host or member reads" on public.session_drawings for select to authenticated
      using (public.is_session_host(session_id) or public.is_session_member(session_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_drawings' and policyname = 'host or member draws') then
    create policy "host or member draws" on public.session_drawings for insert to authenticated
      with check (created_by = (select auth.uid()) and (public.is_session_host(session_id) or public.is_session_member(session_id)));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_drawings' and policyname = 'own lines or the host removes') then
    create policy "own lines or the host removes" on public.session_drawings for delete to authenticated
      using (created_by = (select auth.uid()) or public.is_session_host(session_id));
  end if;
end $$;

revoke all on public.session_drawings from anon;
grant select, insert, delete on public.session_drawings to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'session_drawings') then
    alter publication supabase_realtime add table public.session_drawings;
  end if;
end $$;
