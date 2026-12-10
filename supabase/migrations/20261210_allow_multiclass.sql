-- Multiclassing per session (user, 2026-12-03 / 2026-12-10): the DM allows or doesn't allow characters to take a
-- second class (default: allowed). When it's off, level-up offers only the classes a character already has, and a
-- character with two or more classes can't join. Turning it off later keeps the classes already taken.
-- Safe to run twice.
alter table public.sessions add column if not exists allow_multiclass boolean not null default true;
grant select (allow_multiclass) on public.sessions to authenticated;
grant update (allow_multiclass) on public.sessions to authenticated;

-- The preview a joining player sees now says whether multiclassing is allowed (return type changed: drop + create).
drop function if exists public.session_preview(text);
create function public.session_preview(code text) returns table (
  id uuid, name text, system text, books text[], host_name text, joining_locked boolean, status text, is_host boolean, my_character text, level smallint, bonus_feats smallint, allow_multiclass boolean
)
language sql stable security definer set search_path = '' as $$
  select s.id, s.name, s.system, s.books, p.display_name, s.joining_locked, s.status,
         s.host_id = (select auth.uid()),
         (select m.character_id from public.session_members m where m.session_id = s.id and m.user_id = (select auth.uid())),
         s.level, s.bonus_feats, s.allow_multiclass
  from public.sessions s join public.profiles p on p.id = s.host_id
  where s.invite_code = upper(trim(code));
$$;
revoke execute on function public.session_preview(text) from public, anon;
grant execute on function public.session_preview(text) to authenticated;
