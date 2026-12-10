-- Areas on the session board (user, 2026-12-10: "mark areas, eg cloud of daggers or a wall of fire; leave it for the
-- DM to use as he sees fit"). The DM draws a rectangle, circle or line on a session map, with a colour, an optional
-- label, "difficult terrain" (moving through it costs double) and "only I see it". Players read the areas that aren't
-- hidden, like tokens (20261210_session_maps.sql). Safe to run more than once; no drops.

create table if not exists public.session_areas (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  map_id uuid not null references public.session_maps(id) on delete cascade,
  -- {kind:"rect", x, y, w, h} | {kind:"circle", x, y, r} | {kind:"line", x1, y1, x2, y2}, in squares
  geom jsonb not null check (pg_column_size(geom) <= 2000),
  color text not null default 'red' check (char_length(color) <= 20),
  label text not null default '' check (char_length(label) <= 80),
  difficult boolean not null default false,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists session_areas_session_idx on public.session_areas(session_id);

alter table public.session_areas enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_areas' and policyname = 'host reads all, members the shown ones') then
    create policy "host reads all, members the shown ones" on public.session_areas for select to authenticated
      using (public.is_session_host(session_id) or (not hidden and public.is_session_member(session_id)));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'session_areas' and policyname = 'host writes') then
    create policy "host writes" on public.session_areas for all to authenticated
      using (public.is_session_host(session_id)) with check (public.is_session_host(session_id));
  end if;
end $$;

revoke all on public.session_areas from anon;
grant select, insert, update, delete on public.session_areas to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'session_areas') then
    alter publication supabase_realtime add table public.session_areas;
  end if;
end $$;
