-- Workshop maps (2026-12-02, map builder beta): an account's battle maps. Owner only.
-- The map itself (size, grid, items, paths) is `data`; the painted ground is a picture in the private
-- `maps` bucket at <owner id>/<map id>.webp (or .jpg); `thumb` is a small preview (data URL) for the list.
-- Safe to run more than once.
create table if not exists public.maps (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'battle' check (kind in ('battle', 'world')),
  name text not null default 'Untitled map' check (char_length(name) between 1 and 120),
  data jsonb not null default '{}' check (pg_column_size(data) <= 8000000),
  thumb text check (thumb is null or char_length(thumb) <= 200000),
  terrain text check (terrain is null or char_length(terrain) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists maps_owner_idx on public.maps(owner_id, updated_at desc);
alter table public.maps enable row level security;

drop policy if exists "owner reads" on public.maps;
drop policy if exists "owner inserts" on public.maps;
drop policy if exists "owner updates" on public.maps;
drop policy if exists "owner deletes" on public.maps;
create policy "owner reads" on public.maps for select to authenticated using (owner_id = (select auth.uid()));
-- How many maps the caller has (a policy on maps can't count maps itself: "infinite recursion").
create or replace function public.my_map_count() returns bigint
language sql stable security definer set search_path = '' as $$
  select count(*) from public.maps where owner_id = (select auth.uid())
$$;
revoke execute on function public.my_map_count() from public, anon;
grant execute on function public.my_map_count() to authenticated;
create policy "owner inserts" on public.maps for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.my_map_count() < 200);
create policy "owner updates" on public.maps for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "owner deletes" on public.maps for delete to authenticated using (owner_id = (select auth.uid()));
revoke all on public.maps from anon;
grant select, insert, update, delete on public.maps to authenticated;

-- Activity log: new and deleted maps only (a deleted map's full row is kept there); the builder saves
-- every few seconds, so updates aren't logged.
drop trigger if exists audit_maps on public.maps;
create trigger audit_maps after insert or delete on public.maps for each row execute function public.audit_row();

-- The painted ground pictures (up to 4096 px a side).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('maps', 'maps', false, 26214400, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "maps read own" on storage.objects;
drop policy if exists "maps upload own" on storage.objects;
drop policy if exists "maps update own" on storage.objects;
drop policy if exists "maps delete own" on storage.objects;
create policy "maps read own" on storage.objects for select to authenticated
  using (bucket_id = 'maps' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "maps upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'maps' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "maps update own" on storage.objects for update to authenticated
  using (bucket_id = 'maps' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'maps' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "maps delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'maps' and (storage.foldername(name))[1] = (select auth.uid())::text);
