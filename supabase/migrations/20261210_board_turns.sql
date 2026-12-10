-- A fight on the board (2026-12-10, docs/maps-in-sessions.md). Encounters and the combat tracker are the DM's alone,
-- so the DM's app copies onto the board what everyone may see: whose turn it is (that token glows) and who's down
-- (greyed). Hit points stay with the DM. Safe to run more than once.
alter table public.session_boards add column if not exists turn uuid references public.session_tokens(id) on delete set null;
alter table public.session_tokens add column if not exists down boolean not null default false;
