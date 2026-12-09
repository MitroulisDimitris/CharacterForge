# Monster pictures — how they're made (2026-11-29)

The monster pages show a picture in the header (`artUrl(slug)` in `src/monsters.ts`, map
`src/data/monsterArt.json`, files `public/monster-art/<file>.jpg`, styles `.mon-art` / `.mon-hero.has-art`
beside `.mon-hero` in `src/styles/lookup.css`). The DM's own uploaded picture replaces it. 284 of 322 SRD monsters have one, and 107 of the 111 Monster Manual monsters beyond the SRD (2026-12-05, `docs/wiki-complete.md` task 3).

## User's choices (2026-11-29)

- Keep only the monster and the book's parchment; text removed. Stat-block boxes blend into the parchment;
  decorated first letters, quote notes, sketches and neighbouring monsters are removed; edges fade into the app.
  Samples: https://claude.ai/artifact/YRUSTzVuzmnbRY5XomsXRV
- Layout: computer — picture on the right of the header, fading on all sides; phone — on top.
- Monsters the book doesn't draw: public-domain pictures (Wikimedia Commons) for now; the Forgotten Realms Wiki
  links are kept for later (its downloads are blocked by Cloudflare; the user saves them by hand).
- No label such as "not in the book" anywhere; no credit line under the picture.

## Pipeline (all scripts in `scripts/`, outputs in git-ignored `reference/monster-art/`)

1. `python -I scripts/mmart.py detect [pages]` / `crop` — crops from the user's Monster Manual scan
   (`reference/books/`), boxes in **`scripts/mmart-data/map.txt`** (`slug page x0 y0 x1 y1` in page fractions;
   `dragon:<colour>` = every age). Writes `reference/monster-art/<slug>.jpg` + `index.json`.
2. `python -I scripts/mmart_pd.py search` / `get` — public-domain animals from Wikimedia Commons (generic
   User-Agent, 1.5 s between requests, honours 429 Retry-After, only standard 1280 px thumbnails). Picks in
   **`scripts/mmart-data/pd-picks.json`**, sources (artist, date, licence, page) in
   **`scripts/mmart-data/pd-sources.json`**.
3. `python -I scripts/mmart_web.py` — Forgotten Realms Wiki candidates (links only).
4. `python -I scripts/mmclean.py all reference/monster-art` → `clean/`: automatic text and stat-box removal
   (book crops only; public-domain plates are kept as they are), then the **hand fixes in
   `scripts/mmart-data/fix.txt`** (`erase` / `poly` keep the monster's painted shapes that are mostly outside the
   area; `wipe` erases everything, small ones filled from right around; `crop`). Debug: `python -I
   scripts/mmclean.py <src> <dst> slug…` writes before/after triptychs.
5. `python -I scripts/mmart_app.py` — `clean/` → `public/monster-art/` (max 900 px, JPEG 80, duplicates once) +
   `src/data/monsterArt.json`.
6. `python -I scripts/mmart_index.py` — `reference/monster-art/index.html`, the gallery to inspect.

Still without a picture (38): people (acolyte, archmage, bandit, berserker, commoner, cultist, gladiator, guard,
knight, mage, priest, spy, thug, tribal warrior), some creatures (awakened shrub/tree, mummy lord, ogre zombie,
shrieker, violet fungus, warhorse skeleton) and animals with no usable public-domain plate. Known weak ones:
Steam Mephit (crop is mostly the neighbouring mephit; needs a new crop), Swarm of Insects (labels on the plate).
