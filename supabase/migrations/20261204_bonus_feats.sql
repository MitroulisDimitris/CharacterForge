-- Bonus feats per session (user, 2026-12-04): the DM sets how many extra feats every character gets
-- (default 0, changed with + / −). Joining with another number is allowed: the player gets a note, and a
-- to-do or a warning afterwards. Safe to run twice.
alter table public.sessions add column if not exists bonus_feats smallint not null default 0 check (bonus_feats between 0 and 10);
grant select (bonus_feats) on public.sessions to authenticated;
grant update (bonus_feats) on public.sessions to authenticated;

-- The preview a joining player sees now includes the bonus feats (return type changed: drop + create).
drop function if exists public.session_preview(text);
create function public.session_preview(code text) returns table (
  id uuid, name text, system text, books text[], host_name text, joining_locked boolean, status text, is_host boolean, my_character text, level smallint, bonus_feats smallint
)
language sql stable security definer set search_path = '' as $$
  select s.id, s.name, s.system, s.books, p.display_name, s.joining_locked, s.status,
         s.host_id = (select auth.uid()),
         (select m.character_id from public.session_members m where m.session_id = s.id and m.user_id = (select auth.uid())),
         s.level, s.bonus_feats
  from public.sessions s join public.profiles p on p.id = s.host_id
  where s.invite_code = upper(trim(code));
$$;
revoke execute on function public.session_preview(text) from public, anon;
grant execute on function public.session_preview(text) to authenticated;
