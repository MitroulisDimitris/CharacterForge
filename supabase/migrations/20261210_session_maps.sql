-- Maps in sessions (2026-12-10, docs/maps-in-sessions.md §3): the live board.
-- session_maps   the Workshop maps a DM has ready for a session: a picture of each (bucket session-maps), its size in
--                squares, and per map the fog, the difficult squares and the blocking squares (bits packed as text).
-- session_boards which map is on the board right now (one row per session; no row or map_id null = no board).
-- session_tokens one row per token. Players read only tokens that aren't hidden, so a hidden monster never reaches them;
--                they have no update rights and move their own token only through move_my_token().
-- Safe to run more than once. No drops: policies are created only when missing.

create table if not exists public.session_maps (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  source_id uuid references public.maps(id) on delete set null,
  name text not null default 'Map' check (char_length(name) between 1 and 120),
  picture text check (picture is null or char_length(picture) <= 300),
  w integer not null check (w between 1 and 1000),
  h integer not null check (h between 1 and 1000),
  px real not null default 70 check (px > 0),
  start_hidden boolean not null default false,
  fog text not null default '' check (char_length(fog) <= 200000),
  difficult text not null default '' check (char_length(difficult) <= 200000),
  blocked text not null default '' check (char_length(blocked) <= 200000),
  source_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists session_maps_session_idx on public.session_maps(session_id, created_at);

create table if not exists public.session_boards (
  session_id uuid primary key references public.sessions(id) on delete cascade,
  map_id uuid references public.session_maps(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.session_tokens (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  map_id uuid not null references public.session_maps(id) on delete cascade,
  kind text not null check (kind in ('player', 'monster', 'other')),
  member_id uuid references public.session_members(id) on delete cascade,
  fighter text check (fighter is null or char_length(fighter) <= 80),
  name text not null default '' check (char_length(name) <= 80),
  picture text check (picture is null or char_length(picture) <= 200000),
  size text not null default 'Medium' check (size in ('Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan')),
  x integer not null default 0,
  y integer not null default 0,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists session_tokens_map_idx on public.session_tokens(map_id);
create index if not exists session_tokens_session_idx on public.session_tokens(session_id);

alter table public.session_maps enable row level security;
alter table public.session_boards enable row level security;
alter table public.session_tokens enable row level security;

do $$
begin
  -- session_maps: members read, the host does everything
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_maps' and policyname = 'host or member reads') then
    create policy "host or member reads" on public.session_maps for select to authenticated
      using (public.is_session_host(session_id) or public.is_session_member(session_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_maps' and policyname = 'host writes') then
    create policy "host writes" on public.session_maps for all to authenticated
      using (public.is_session_host(session_id)) with check (public.is_session_host(session_id));
  end if;
  -- session_boards: the same
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_boards' and policyname = 'host or member reads') then
    create policy "host or member reads" on public.session_boards for select to authenticated
      using (public.is_session_host(session_id) or public.is_session_member(session_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_boards' and policyname = 'host writes') then
    create policy "host writes" on public.session_boards for all to authenticated
      using (public.is_session_host(session_id)) with check (public.is_session_host(session_id));
  end if;
  -- session_tokens: the host reads all and writes; members read only what isn't hidden
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_tokens' and policyname = 'host reads all, members the shown ones') then
    create policy "host reads all, members the shown ones" on public.session_tokens for select to authenticated
      using (public.is_session_host(session_id) or (not hidden and public.is_session_member(session_id)));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_tokens' and policyname = 'host writes') then
    create policy "host writes" on public.session_tokens for all to authenticated
      using (public.is_session_host(session_id)) with check (public.is_session_host(session_id));
  end if;
end $$;

revoke all on public.session_maps, public.session_boards, public.session_tokens from anon;
grant select, insert, update, delete on public.session_maps, public.session_boards, public.session_tokens to authenticated;

-- A player moves their own token (the DM moves every token through the table itself). Only x and y change.
create or replace function public.move_my_token(tid uuid, nx integer, ny integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  t public.session_tokens;
  m public.session_maps;
  n integer;
begin
  select * into t from public.session_tokens where id = tid;
  if t.id is null or t.kind <> 'player' or t.member_id is null
     or not exists (select 1 from public.session_members sm where sm.id = t.member_id and sm.user_id = (select auth.uid())) then
    raise exception 'You can only move your own token.';
  end if;
  if not exists (select 1 from public.sessions s where s.id = t.session_id and s.status = 'active') then
    raise exception 'This session has ended.';
  end if;
  select * into m from public.session_maps where id = t.map_id;
  n := case t.size when 'Large' then 2 when 'Huge' then 3 when 'Gargantuan' then 4 else 1 end;
  if nx < 0 or ny < 0 or nx + n > m.w or ny + n > m.h then raise exception 'That square is off the map.'; end if;
  update public.session_tokens set x = nx, y = ny, updated_at = now() where id = tid;
end $$;
revoke execute on function public.move_my_token(uuid, integer, integer) from public, anon;
grant execute on function public.move_my_token(uuid, integer, integer) to authenticated;

-- Pictures of the session's maps: <session id>/<session map id>.webp. Members read, the host writes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('session-maps', 'session-maps', false, 15728640, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- Folder names are compared as text, so a folder that isn't a session id is simply refused.
create or replace function public.session_folder(folder text, host_only boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.sessions s
    where s.id::text = folder
      and (s.host_id = (select auth.uid())
           or (not host_only and exists (select 1 from public.session_members m where m.session_id = s.id and m.user_id = (select auth.uid()))))
  );
$$;
revoke execute on function public.session_folder(text, boolean) from public, anon;
grant execute on function public.session_folder(text, boolean) to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'session maps: read') then
    create policy "session maps: read" on storage.objects for select to authenticated
      using (bucket_id = 'session-maps' and public.session_folder((storage.foldername(name))[1], false));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'session maps: add') then
    create policy "session maps: add" on storage.objects for insert to authenticated
      with check (bucket_id = 'session-maps' and public.session_folder((storage.foldername(name))[1], true));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'session maps: change') then
    create policy "session maps: change" on storage.objects for update to authenticated
      using (bucket_id = 'session-maps' and public.session_folder((storage.foldername(name))[1], true))
      with check (bucket_id = 'session-maps' and public.session_folder((storage.foldername(name))[1], true));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'session maps: remove') then
    create policy "session maps: remove" on storage.objects for delete to authenticated
      using (bucket_id = 'session-maps' and public.session_folder((storage.foldername(name))[1], true));
  end if;
end $$;

-- Live updates (Supabase Realtime): changes to these tables reach the open boards, each reader through their row rules.
do $$
declare t text;
begin
  foreach t in array array['session_maps', 'session_boards', 'session_tokens'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- The second test account for the browser scripts (the player side), made with a fake email (user, 2026-12-10).
update auth.users set email_confirmed_at = now() where email = 'cf.player2.test@example.com' and email_confirmed_at is null;
