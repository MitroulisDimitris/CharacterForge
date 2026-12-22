-- Thin walls from the Workshop (2026-12-11, Chrome QA: "Workshop walls don't become blocking walls on the session map").
-- The Workshop draws walls on the lines between squares; they are kept as edges between squares (src/edges.ts), packed
-- like the fog. Written when the DM adds or updates the map; the DM's own painted walls stay in `blocked`.
-- Safe to run more than once; no drops. Run after 20261210_board_extras.sql.
alter table public.session_maps add column if not exists walls text not null default '';
