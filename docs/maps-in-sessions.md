# Maps in sessions: the live board (plan, 2026-12-10)

The user asked (2026-12-10): "plan the maps in sessions". Earlier decisions this builds on (CHECKLIST "Later", 2026-11-29 /
2026-12-02, `docs/map-builder.md` §1): maps are made in the Workshop and **used in sessions**; a **live playable board**
with tokens for characters and monsters that players and the DM move live; first-version extras **fog / hidden
areas**, **notes on the map (DM only)**, **monsters placed from an encounter** wait for this board; building happens on
a computer, **phones view and play**. `REQUIREMENTS.md` still lists "Maps, battle grids, or a virtual tabletop" as a
non-goal: update it when this is approved.

The user's answers (2026-12-10) are in §7; the plan below follows them.

## 1. What a session gets

**The DM** (session page, a new tab **Map** after Encounters):
- **Maps for this session:** pick maps from the Workshop to have ready (a strip of previews). One is **on the
  board** at a time; "Show to players" switches it, "Hide the board" takes it away.
- **The board:** the map with the grid, every token, the fog, and the DM's notes. Drag tokens, paint fog, measure.
- **Tokens:** every player's character is placed by its seat (their portrait crest); monsters come from an encounter
  ("Put on the map" on the Encounters tab, or a list beside the board), each with its size from the stat block.
- **Fog:** whatever the DM allows: per map, "Start hidden" (the DM reveals as the party explores) or "Start shown"
  (the DM hides what players shouldn't see yet). The DM reveals and hides with a brush or a rectangle, in squares. The
  DM sees hidden parts dimmed; players see nothing there.
- **Difficult terrain:** the DM marks squares as difficult (a brush, like the fog); they show as a faint hatch to
  everyone, and moving into one counts double (below).
- **Hidden monsters:** the DM can hide any monster token (and its name) from players until it's revealed; hidden ones
  show dimmed on the DM's board only.
- **Notes on the map** (DM only): pins with a line of text, made in the Workshop on the map itself (they belong to the
  map, decision 2026-11-29). Never sent to players.
- **Combat:** while a fight runs (combat tracker), the board shows whose turn it is (the token glows, rule 13: glow =
  act now), and the DM sees monsters' hit points as a ring on their token. Down / dead tokens grey out.

**The players** (their session page, the board above the rest when the DM shows one; the whole width on phones):
- The map with the revealed parts, every visible token, their own token outlined.
- **Move their own token** (the DM can move everyone's): drag (mouse) or tap the token then tap a square (phone; easier than dragging
  with a finger). While moving, the distance shows in feet, counted by the PHB grid rule (below).
- Pinch / scroll to zoom, drag the empty map to look around, "Find me" centres on their token.
- Nothing about monsters beyond what the token shows (name and picture), and nothing of the hidden ones.

**Both:** a ruler (feet and squares), live updates within about a second, works in Dark and Light (the map picture
itself is the same in both; the frame and controls follow the look).

## 2. Rules used (from the books)

- **Player's Handbook, page 192, "Variant: Playing on a Grid":** each square is 5 feet; move square by square;
  entering a square costs 1 square of movement **even diagonally**; difficult terrain costs 2; diagonal moves can't
  cross the corner of a wall or anything that fills its space; ranges are counted by the shortest route, from a
  square next to one creature into the other's space.
- Every square counts 5 feet, diagonals too (user, 2026-12-10: the DMG's 5/10 option is not used). **Difficult
  terrain** (PHB p. 190: every foot in it costs 1 extra foot, however many things make it difficult; p. 192: entering a difficult square costs 2 squares, 10 feet). The distance
  shown while moving is the cheapest path's cost over the squares crossed, difficult ones counted double, diagonals not
  cutting a corner of a blocking thing (corners: only where the DM marked squares as blocking; walls in the picture
  don't block on their own).
- **Player's Handbook, page 191, "Size Categories":** Tiny 2½ by 2½ ft, Small and Medium 5 by 5, Large 10 by 10,
  Huge 15 by 15, Gargantuan 20 by 20 or larger. Token sizes follow this (monsters' size is in their stat block).
- Not modelled (the DM runs the game, `REQUIREMENTS.md`): line of sight, light and darkvision, opportunity attacks,
  movement left in a turn. The distance shown while moving is a help, not a limit.

## 3. How it works (design)

**The map players get is a picture.** When the DM puts a map on the board, the app asks the Workshop builder to draw
it (its PNG export, at most 70 px a square) and uploads that picture for the session. Players load one picture, not
the 19 MB builder, so phones stay quick. Editing the map stays in the Workshop; a changed map shows "Update the board"
in the session. Large maps (up to 3,000 ft) are drawn smaller so the picture stays within phone limits (iPhone Safari
refuses canvases over about 16.7 million pixels): at most about 4,096 px on its long side, more only for the DM's own
view. **The fog, tokens and grid are drawn by the app over the picture**, not baked in.

**Storage** (one migration, for the user to run, like the others):
- `session_maps`: the maps chosen for a session (id, session id, the Workshop map's id, name, picture path, size in
  feet, grid feet, when the picture was made). Host writes; members read.
- Private bucket `session-maps`: `<session id>/<id>.webp`. Members can read their session's folder, the host writes.
- `session_boards` (one row per session): which map is shown, the fog and the difficult squares (one bit per square
  each, packed as text; a 3,000 ft map is 600 × 600 squares, about 60 KB each), whether the map started hidden.
  Host writes; members read. **No tokens in it** (reviewer, 2026-12-10: one readable row would hand players the
  hidden monsters too).
- `session_tokens` (**one row per token**): session id, map id, kind (player | monster | other), member id or
  encounter fighter id, name, picture, size, x, y, hidden. Row rules: the host reads and writes every row;
  members read only rows with `hidden = false`, so a hidden monster never leaves the database for a player.
  **Players have no update rule** (row rules can't limit which columns change, so a player could unhide or rename);
  they move only through `move_my_token(token, x, y)`, a database function that checks the token is a player token
  on the caller's own seat and changes only x and y.
- DM notes stay in the Workshop map's own data (`maps`, owner only), so they can never reach players. The picture
  drawn for a session leaves the note pins out.
- Accepted: the fog is drawn over the full picture, so a player who digs the picture out of the page could see
  under it (most virtual tabletops work the same way).

**Live updates: Supabase Realtime** (part of the Supabase library the app already uses; nothing new to install). The
board subscribes to its `session_boards` row and its `session_tokens` rows; a move is saved when the token is
dropped, and everyone sees it at once. While a token is being dragged, its position is also broadcast (not saved)
so others see it slide, **only for visible tokens** (broadcasts skip row rules). When the DM hides a token,
players' row rules stop sending its changes, so the DM also broadcasts "gone" (the token id only) and players drop
it; players also re-read the tokens whenever the board row changes. If Realtime can't connect, the board falls
back to reading every few seconds (like the dice at the table).

**The board component** (`components/Board.tsx`, styles `src/styles/board.css`): the picture in a pan/zoom view, fog
on a canvas (one pixel per square, scaled up and softened), tokens as real buttons over it (keyboard and screen
readers, 44 px touch targets at any zoom). The same component for the DM and players; the DM gets the tools.

## Status (2026-12-10)

Built and checked against the real database (`node scripts/qa-session-map.mjs [light] [phone]`: 41 of 41 on PC, 38 of
38 on a phone, Dark and Light; the DM and a player in two browsers): tasks 1–7 and 10, plus **areas** (user,
2026-12-10: "mark areas, eg cloud of daggers or a wall of fire; leave it for the DM to use as he sees fit"). Both
migrations run by the user: `20261210_session_maps.sql`, `20261210_session_areas.sql`.

- Files: rules `src/grid.ts` (tests `grid.test.ts`), data + live `src/board.ts`, the picture `src/boardPicture.ts` (the
  builder's `{cf:"picture"}` message), board `components/Board.tsx`, areas `components/BoardAreas.tsx` +
  `components/AreaPanel.tsx`, Map tab + players' board `components/SessionMap.tsx`, styles `src/styles/board.css`.
- **Areas** (table `session_areas`, same row rules as tokens): the DM draws a circle (on a grid corner), rectangle or
  line (5 ft wide) with a colour, an optional label, "Difficult terrain" (its squares cost double for every move) and
  "Only I see it". Click to pick and change it, drag to move it, Remove. Players see the visible ones live; a hidden
  one goes at once (a "gone" broadcast).
- Learned: a Realtime listener on a table that doesn't exist silences every table change on that channel while the
  channel still says SUBSCRIBED; the board listens to areas only once the table is there, and re-reads every 30 s anyway.
- **Fog** (task 8, done 2026-12-10): `session_maps.fog` (1 = hidden). DM: Fog → Reveal / Hide with a 5, 15 or 25 ft
  brush or a rectangle, Hide everything (also sets `start_hidden`) / Reveal everything. Players see it solid (over the
  map and its areas; tokens wholly under it aren't drawn, their own always is); the DM sees through it at 60 %.
  Drawn by `components/BoardFog.tsx`, tools `components/FogPanel.tsx`, rules `paintBits` / `fillBits` / `allFogged`.
  Accepted: monster tokens under the fog still reach players' browsers (hide them with "Hide from players" for that).
- **Monsters from encounters** (task 9, done 2026-12-10): DM: Monsters → an encounter → "Put them on the map" (hidden
  from players at first, a tick): one token per monster, size from its stat block, its picture (`components/BoardMonsters.tsx`).
  A picked monster: "Show to players" / "Hide from players". The fight: after each combat-tracker save the DM's app
  calls `syncFight` (board.ts), linking tokens to fighters (by id, or by name for tokens placed before the fight) and
  writing `session_boards.turn` (that token glows for everyone) and `session_tokens.down` (greyed with a red cross).
  The DM sees hit-point rings on monsters (from the encounter's fight). Columns: migration `20261210_board_turns.sql`.
  Not done: a player at 0 HP greys out only at the tracker's next save (their HP is saved apart from the fight).
- **DM notes** (task 3, done 2026-12-10): the builder's **DM note** tool (K): click to pin, type a line, drag to move,
  Delete. Saved as `notes` [{id, x, y, text}] (feet) in the Workshop map's data, drawn only in `overlay()` (never in
  `drawMap`, so never in the session picture, exports or thumbnails). The DM's board reads them from the Workshop map
  (`loadNotes` in `src/maps.ts`; `maps` is owner-only, players can't) and shows them with the **Notes** button
  (`components/BoardNotes.tsx`). Browser checks: `node scripts/qa-map-notes.mjs` (builder), and `qa-session-map.mjs`.
- **A player at 0 HP** greys out at once: the combat tracker syncs the board when it saves a player's HP too (`toBoard`).
- **The extras from §5** (2026-12-10, user: "do them all"; migration `20261210_board_extras.sql`, each guarded: without
  it the buttons ask for the update or stay away):
  - **Walls and light** (`components/SightPanel.tsx`, rules `src/vision.ts`, board side `BoardSight.tsx`): the DM paints
    walls (the map's `blocked` squares: they already stopped movement) with the fog's brush, sets the map Bright / Dim
    / Dark, and ticks "Players see only what their tokens see". Then each player's board darkens what none of their own
    tokens sees (line of sight through walls; in the dark only light and darkvision) and leaves out the tokens there.
    A picked token gets a light (candle 5, torch 20, lantern 30 ft bright, as much dim: PHB equipment) and darkvision
    (filled in from the character when the party is placed: `TableCard.darkvision`). Like the fog, on screen only.
    Walls stop players' moves in the app's own screens (routes go round them); `move_my_token` doesn't check walls.
    Sight is worked out from saved token positions, and only when it can hide something (walls, or a dark map).
  - **Cones, and circles centred on a creature** (`AreaGeom` "cone" in `grid.ts`, PHB "Areas of Effect"): a circle
    started on a token is centred on it; a cone starts on a corner or edge middle.
  - **More maps shown at once** (`session_maps.shown`): "Also show to players" on a map that isn't on the board; players
    switch between them above their board.
  - **Players mark their own areas** (`session_areas.created_by` + row rules): Mark an area on their board (no "Only I
    see it"); they change and remove only their own.
  - **Drawing during play** (`session_drawings`, `src/boardDrawings.ts`, `BoardDrawings.tsx`, `PenPanel.tsx`): Draw,
    a colour, Clear my lines (the DM also Clear all lines).
  - **Party marker** (⋯ → Add a party marker): a token "The party" for a world map.
- Left: a check on a real iPhone.

## 4. Tasks

1. Book rules as code: grid distance (every square 5 ft, difficult squares double, corners), creature sizes to
   squares; tests.
2. Migration: `session_maps`, `session_boards`, `session_tokens`, the bucket, row rules, `move_my_token`, Realtime on
   both tables, and the confirm line for the second test account.
   Reads fall back when it hasn't run (like the other session columns).
3. Workshop: a "draw the picture for a session" message to the builder (it already exports PNG), with the size cap;
   DM notes as pins in the builder (a Notes tool), kept in the map's data.
4. Session **Map** tab (DM): pick maps, show / hide, update a changed map.
5. The board: picture, grid, pan / zoom (mouse, wheel, pinch), ruler, "Find me".
6. Tokens: players' seats (portraits), drag and tap-to-move, distance while moving, sizes.
7. Live: Realtime subscription, drag broadcast, save on drop, fallback polling, reconnect.
8. Fog ("Start hidden" / "Start shown"): brush and rectangle, reveal / hide all, the DM's dimmed view; difficult
   terrain with the same brush.
9. Encounters → tokens ("Put on the map"), hidden monsters, the combat tracker's turn glow, monster HP rings for the
   DM, down / dead.
10. Players' session page: the board when shown; phone layout.
11. Light look, phone and iPhone checks; browser script with the test account (the player side needs a second test
    account, see §7).
12. Docs: `REQUIREMENTS.md` (non-goal removed), CHECKLIST, CLAUDE.md line, this file's status.

A first useful cut is tasks 1–7 and 10 (a shared map with moving tokens); fog (8) and encounters (9) follow.

## 5. Not in the first version

Line of sight and lighting, walls that block movement, drawing on the board during play, area-of-effect templates
(spheres, cones), several maps visible at once, world maps with a party marker (a world map can still be shown as a
picture; the grid is simply off), building maps on phones (decided 2026-11-29), an AI "describe your map" step.

## 6. Risks

- **Phone memory:** big pictures on older iPhones; the cap in §3 and one picture per map keep it down. To check on a
  real iPhone (we can't test iOS Safari here).
- **Realtime limits / outages:** the polling fallback keeps the board working, only slower.
- **The builder must be open to draw the picture:** putting a map on the board opens it hidden in a frame, once per
  update (a few seconds for a large map). The DM's computer does it; players never load the builder.

## 7. The user's answers (2026-12-10)

1. Tokens: **each player moves their own; the DM can move all.**
2. Fog: **whatever the DM allows** (per map: start hidden or shown).
3. Distance: **every square counts 5 ft; take difficult terrain etc. into account.**
4. **The DM can hide monsters.**
5. A second test account for the player side: **make one with a fake email** (the user, 2026-12-10); SQL may be run
   in the Supabase dashboard, but the dashboard holds back statements it deems dangerous.
