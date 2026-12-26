# Character Forge — progress checklist

What's built and what's next, in order. `[x]` = done and checked, `[ ]` = not done yet.
Details for each item are in `REQUIREMENTS.md` (section numbers in brackets).
Last updated: 2026-12-26 (Levels 11–20 for every 2014 class. Before: Maps in sessions: the shared board with tokens, areas, fog, monsters, fights, DM notes, walls and light, drawing; needs `supabase/migrations/20261210_session_maps.sql`, `20261210_session_areas.sql`, `20261210_board_turns.sql` and `20261210_board_extras.sql`; before that: Multiclassing: level up into any class the scores allow, every rule from PHB p163-165 and Tasha's p10, one part per class on the Class, Spells, Abilities and Progression tabs, the session switch (needs `supabase/migrations/20261210_allow_multiclass.sql`); before that: Workshop: layers, painted mountains, 84 pieces (dungeon kit, interiors, ships, horses); before that: code health: rules engine split into parts ready for multiclassing, styles in one file per feature, `docs/code-health.md`; before that: Wiki: classes to 20 with book text, all 126 sections; the 111 Monster Manual monsters the SRD lacks, with pictures; book text for items, feats, races and backgrounds; Tasha's class lists on 6th–9th-level spells; before that: book filter in every section, 6th–9th-level spells from the books; before that: Inspiration and bonus feats on characters, bonus feats per session; before that: levels 6–10 done: all 20 tasks, every class and subclass levels up to 10, `docs/levels-6-10.md`; built: the map builder in the app as the Workshop, beta; before that: search that forgives typos everywhere; before that: progression trees for all 13 classes; damage animations; book and page on every Wiki entry; per-session versions; dice at the table).

---

## Waiting for your check (built 2026-11-24/25)
Tick each one once you've looked at it in the app. Until then they count as built, not verified.

- [x] **Run the SQL for the easter eggs' song** in Supabase (done 2026-12-25)
- [ ] **Levels 11–20 for all 13 classes** (2026-12-26; `docs/levels-11-20.md`): level a character past 10; a warlock's Mystic Arcanum, a wizard's Spell Mastery and Signature Spells, the Hunter's and Totem Warrior's later choices, 6th–9th-level spells; the Progression tree and the final story go to 20
- [ ] **Wiki: a DM section** (2026-12-26): everything for the Dungeon Master in 26 topics (At the table, Preparing, Your world and campaign), out of Rules; a die on every random table, and the dice in the text roll
- [ ] **Add the song**: Settings → Account → Song
- [ ] **Easter eggs in Settings** (2026-12-25; `docs/easter-eggs.md`): save the name Ye; + past 120%; 30 seconds of nothing; Motion back and forth 6 times; 5 taps on the title
- [ ] **Chrome QA fixes** (2026-12-25; `docs/qa-2026-12-25.md`): a skill both race and background give gets a **Replacement skill** card (any other skill, PHB); "Go" scrolls to the choice, also on the step you're on; "Just changed" sits above the buttons and goes on the next step; "Use this equipment" waits until the weapon is picked; the level 4 increase suggests the class's main ability; no borrowed hit points or spell slots before a class; ability scores fit on a phone; the race's feat (Variant Human, Custom Lineage) is yours to choose, not Alert already; the subclass text gives Tasha's rule for changing it; the dice result goes when the level-up opens; small wording fixes
- [ ] **The app feels alive, your picks** (2026-12-22; `docs/alive-plan.md`): buttons go down when pressed; hit points count and flash; the level ring swings; spell slots pop quietly; a picked card gets a stamped check; cards arrive one after another when you change tab or step; embers in the class colour behind the hero, more with each level; the page takes the class colour and the crest its race's marks; empty screens say something different each time; "New" and "Level up ready" tags on My characters
- [ ] **To do: an (i) on everything you have to remove** (spells, cantrips, spellbook, invocations, infusions, Metamagic, Magical Secrets, subclass picks, languages, attuned items, weight) shows how the limit is reached (user, 2026-12-22)
- [ ] **Artificer 10 can attune to 4 items** (it stopped at 3; found 2026-12-22)
- [ ] **Progression: a choice you've made shows "Your pick" with Change**, not the whole list again (feedback, 2026-12-22)
- [ ] **Settings page and Dark backgrounds** (2026-12-22; `docs/alive-plan.md`): Look (Dark / Light / Match device, four Dark backgrounds, app size, motion), Dice and play (3D dice or numbers only, average or rolled hit points, books for new characters, keep the screen on), Account (name, password, a copy of all characters, log out)
- [x] **Run the SQL for Settings** in Supabase (done 2026-12-22; Dice and play follow the account)
- [ ] **Hover effects and more life, your picks** (2026-12-22; `docs/alive-plan.md`): the pointer lights the cards you pick from; cards that open something rise; class icons move when you point at them; Damage / Heal show the result before you click; slots show what a tap spends; spells wake up in their element; the crest shows hurt, close to death, poisoned, raging, concentrating, inspired; the Party tab reacts to rolls, damage and newcomers
- [ ] **Maps in sessions, first part** (2026-12-10; `docs/maps-in-sessions.md`): a session's new **Map** tab (DM): + Add a map (from your Workshop), Add the party, Show to players / Hide the board, Update the map after a Workshop change, drag any token; **Mark an area**: circle, rectangle or line, colour, label, Difficult terrain, Only I see it; click an area to change it, drag to move it. Players: the board above their table, move their own token (drag, or tap it then tap a square), the distance in feet while moving (every square 5 ft, difficult squares double); zoom, Fit, Find me, Ruler, Grid. **Fog**: Fog → Reveal / Hide with a 5, 15 or 25 ft brush or a rectangle, Hide everything / Reveal everything (players see nothing under it, you see through it); **Monsters**: put an encounter's monsters on the map (hidden at first), pick one → Show to players / Hide from players; in a fight the token whose turn it is glows for everyone, fallen monsters grey out, you see hit-point rings (needs `supabase/migrations/20261210_board_turns.sql`). **DM notes**: the Workshop's DM note tool (K) pins a line of text; it shows on your board (Notes button), never to players. **Walls and light** (needs `supabase/migrations/20261210_board_extras.sql`): paint walls, Bright / Dim / Dark, "Players see only what their tokens see", a torch or darkvision on a picked token; **Cone** areas and circles centred on a creature; **Also show to players** for a second map; players **Mark an area** of their own and **Draw**; ⋯ → Add a party marker.
- [ ] **Feedback fixes** (2026-12-10, all 8 open notes): Workshop Layers has no drop-down any more (new things go on their usual layer; click a layer to put them there; "Usual layers" switches back); creation's Back / Skip for now / Next are one slim bar with Feedback beside it; the Ranger's Tasha's sentence wraps; a Deft Explorer skill that lost its proficiency: the to-do opens the Class tab; "Sent. Thank you!" goes when you type a new note
- [ ] **Workshop: layers, painted mountains, new pieces** (2026-12-09): open a map → right panel **Layers**: "+ New layer" (goes on top, and new things go on it); "New things go on" = their usual layer (as before) or a layer you pick (clicking a layer's name picks it too); each layer: eye (show/hide), lock, rename in place, ⋯ Move up / Move down / Select its things / Delete layer (its things move to the layer below; Undo brings it back); with things selected: "On layer" moves them. A thing on a higher layer is drawn over the ones below. Old maps open looking the same, with the layers Hills and mountains / Ground details / Props / Buildings and trees. **Land** group: Mountain (snowy, rocky, green, desert), Mountain range, Hill, Rocky outcrop, Cliff (line); the large ready maps (valley, frontier, the frozen north, desert…) now have painted mountains. New groups **Dungeon** (walls, cave wall, pillar, stairs, rubble, portcullis, iron door, trapdoor, sarcophagus, altar), **Water** (pier, sailing ship ×3), **Animals** (horse ×3, horse and cart), and Furniture / Props (bar counter, fireplace, kitchen stove, wardrobe, rugs ×3, baskets of goods, banners). Paths: "Rocky ledge" style; Cliffs / Cave walls / Pier / Banners along the edges
- [ ] **Aldric for races** (2026-12-09): on the race step, Aldric's strip (open by himself once you've talked to him): "What's your character like?" and "And to look at?", "Suits you" on up to 3 races, "I'd pick Wood Elf" with a Choose button that also sets the subrace
- [ ] **Aldric for subclasses** (2026-12-09): a Cleric, Sorcerer or Warlock at creation, or any class at its subclass level-up: Aldric's strip above the list (open by himself once you've talked to him on the class step), two questions with one-tap chips (tap again to undo), "Suits you" on his picks, "I'd pick …" with a Choose button, × to hide. Answers are kept on the character, so at level-up he already knows if you like it simple
- [ ] **Ask Aldric** (2026-12-09, mockup canvas "Help me choose — the innkeeper"): New character → Class → "Not sure? Ask Aldric". The innkeeper fades up out of the dark, breathes, blinks, nods at each new line; the bar drifts behind him and shifts against him when you move the mouse over the picture; lantern flicker and drifting dust. Four questions, one tap each (skip any); his 3 picks with a reason and "Choose …"; closing marks them "Suits you" in the list ("Hide his picks" removes the tags). Check on your phone (picture on top) and in Light
- [x] Run `supabase/migrations/20261204_bonus_feats.sql` in the Supabase SQL editor (run by the user 2026-12-04)
- [ ] **Inspiration** (2026-12-04): the star on the Sheet tab, under the numbers; tap when the DM gives it, tap again when you spend it (filled gold = you have it). The DM sees it on the Party card (★ Inspiration) and in the player's sheet; the PDF ticks its box
- [ ] **Bonus feats on a character** (2026-12-04): Abilities tab, at the bottom: "+ Add a bonus feat", then the Bonus feats card (− / + for how many, pick each feat; its +1 and effects count like any feat); an empty slot is a to-do
- [ ] **Bonus feats per session** (2026-12-04, after the SQL): Host a session → "Bonus feats" − 0 + (default 0); the host changes it later next to the session's level. Joining with fewer or more shows a note (not a block). Fewer chosen than the session gives: a to-do "Bonus feats: choose N more (…, <session>)". More than it gives: a warning triangle on the DM's Party card and on the player's own card in that session (and a grey note in the character's To do). Not tested in a browser yet (needs the SQL and two accounts)
- [ ] Progression tab (next to Sheet): each class's tree, one row per level, its own look; tap a step to read it; choices (subclass, fighting style, metamagic, pact boon, invocations) glow gold and can be picked right there. Try a level-up: after the level-up window closes, the tree tells the class's story and the "Level up!" card shows; at level 5 the Sorcerer, Fighter and Wizard get their big final story. Check on your phone too (the details open as a sheet from the bottom)
- [ ] Portrait feedback item marked fixed; the sender sees "every character has a portrait; tap the circle on the character (or ⋯ → Add a portrait)" (11 feedback items still open)
- [ ] Wiki: every entry shows its book and page ("Player's Handbook, page 46"): open a few in each section (classes, subclasses, races, backgrounds, feats, conditions, rules, items, spells, monsters) and compare with your books
- [ ] Monsters: the 33 that had no Monster Manual page now have one (Adult Red Dragon, Imp 69, Frost Giant 151…). Some pages are where the monster's section starts, not its stat block
- [ ] Run `supabase/migrations/20261124_unverified_cleanup.sql` in the Supabase SQL editor (removes "kpalandreou", nightly removal after 3 days; safe to run twice). Then tick the item in §3
- [ ] **Per-session versions** (built 2026-11-24, mockup approved; `supabase/migrations/20261124_session_versions.sql` has run). Check: joining with a character that's already in another session asks **Join and make a copy** or **Make a version** (a first session joins without asking); a version opens from the session's "Open sheet"; the **Version** dropdown at the top of the character page switches between My character and each session version; the gold strip shows "<Session> version · changes here stay in this session" and "Different from My character"; a level, spell or item changed in a version doesn't change My character (and the reverse); HP and trackers are separate per version. Not tested in a browser yet (needs two accounts in one session)
- [ ] **Dice at the table** (built 2026-11-24, mockup page "Dice at the table"): first run `supabase/migrations/20261124_session_rolls.sql` in the Supabase SQL editor (safe to run twice). Then check: the player's session page shows the character with Normal / Advantage / Disadvantage and five groups (Checks and saves, Skills, Attacks, Spells, Class dice); every chip throws the 3D dice and the result window says "Sent to your DM"; "Your rolls tonight" lists them; the DM's new **Rolls** tab (gold dot when new rolls come in) shows **Everyone** or one player, with that player's rolls, natural 20s and natural 1s; natural 20s gold, natural 1s red. No history (your call): only the last 12 hours show, older rolls are deleted. A version seat rolls with its own numbers. Not tested in a browser yet (needs the SQL and two accounts in one session)
- [ ] Host removes a player again (fixed 2026-11-24): Party tab → a player's ⋯ → **Remove from session…** (the button had been in the "Who's playing" list, which the host's tabbed page no longer shows)
- [ ] DM's Rolls tab (2026-11-24, your notes): a new roll slides in at the top and pushes the list down (gold flash that fades); one faint gold line marked **New** under the newest group of rolls (at the first pause of a minute or more from the top; only one line); the character circles the DM sees (Rolls, Party cards, a player's page) show a thin health ring, green above half, yellow above a quarter, red below
- [ ] Hero is the default skin (2026-11-24): new devices, and devices that only had the old default Dark saved, open in Hero; a skin picked by hand in the Skin menu stays
- [ ] Player's session page (2026-11-24): "Your rolls tonight" fills the right side (full height, newest on top, older ones fade out at the bottom, no scroll box) and new rolls slide in like on the DM's list; HP and "Who's playing" stay under the dice on the left. Phones: the rolls go under the rest
- [ ] Damage animations, new version (2026-11-25, mockup page "Damage animations", boards "Every damage type" and "How it was dealt"): every damage / healing type tells a short story (a bolt flies in, the hammer swings and rests, an arrow thunks in and quivers, frost spreads…) while a WebGL effect runs across the whole roll line or result card (nothing on the left, full at the number). In the DM's Rolls list and "Your rolls tonight" a roll that comes in plays once it has slid in, slows to a stop over ~3 s and holds with the number whole; rolls already there show the held picture; past the newest 20, just the coloured banner. The result card (rolling anywhere) does the same, bigger. The old CSS animations are gone. Fire and piercing open by how the damage was dealt: ranged (bolt / arrow), melee (fiery swing / blade thrust), area or save (the line erupts / a hail of points); unknown plays as area. Natural 20/1 not yet (user will look again). Check on a phone, iPhone Safari, and in Parchment
- [x] Run `supabase/migrations/20261125_session_rolls_via.sql` (2026-11-25, run by the user): saves how each damage roll was dealt, so the DM's list opens fire and piercing the right way. Until it runs, rolls still send and show, as "area"
- [ ] Sign-up "Check your email" screen shows: "An account that isn't verified within 3 days is removed, so you can sign up again." (3 days or 1 day: your call)

---

## Before accounts (already in the app)
- [x] Character library, guided creation, editor, level up / down with "skip for later"
- [x] D&D 5e 2014: all 12 classes + Artificer, levels 1–5, PHB + Xanathar's + Tasha's
- [x] Rules data cross-checked against the SRD and the books
- [x] Skins: Hero, Dark, Parchment
- [x] Tap-to-use spell slots / sorcery points, Short / Long rest
- [x] Live previews while choosing, "Just changed" notes, new-player help
- [x] JSON export / import, PDF download
- [x] Feedback button (saved on this computer only, for now)

## 1. Sheet tab
- [x] Stats, "In play" pips and full summary moved out of the sidebar into a first **Sheet** tab
- [x] Sheet tab opens first when a character opens
- [x] Sidebar keeps portrait, name, To do, Level up, ⋯ menu
- [x] Works in Hero, Dark and Parchment
- [x] One column on narrow screens (slots and points on top)
- [x] Rolled ability scores with real dice (4d6, drop the lowest; pick which roll goes where, swap between abilities) (2026-11-17)
- [x] Leaving character creation asks first (Cancel, back, logo, closing the tab); the draft stays on this device (2026-11-17)
- [x] Calmer Sheet tab (2026-11-23, feedback "UI is cramped" on a phone; mockup canvas "Sheet tab on phone — cleaner"): key numbers on top (AC, Speed, Initiative, Prof + Spell DC / attack); one roll row (Normal / Advantage / Disadvantage + Dice, the tip under it); conditions, exhaustion and concentration behind one **Status** line (gold when something is on) that opens a panel (from the bottom on phones); saving throws inside the ability tiles; all 18 skills, attacks, class dice and senses as before. Phones: the name, portrait and HP scroll away and the tabs stay pinned. Creation and the DM's party view keep the full strip (HP, slots, sorcery points)

## 2. Accounts, part 1 (login + characters online)
- [x] Supabase tables: `profiles`, `characters`, with security rules (each account sees only its own)
- [x] Login page (email + password, show password, plain-word errors)
- [x] *My characters* loads from the account
- [x] Changes save to the account automatically (retries if offline, warns before closing)
- [x] "Saved to your account" status on the sheet
- [x] Account name + Log out in the library sidebar
- [x] Your account created (admin)
- [x] Your 2 local characters moved into the account (efiah, Parry Hotter)
- [x] Supabase security check: open warning fixed (one dashboard setting left, see below)
- [ ] Turn on "leaked password protection" in the Supabase dashboard (optional, your choice)

## 3. Accounts, part 2
- [x] One active login per account: a new login logs out the other devices (with a message)
- [x] Activity log in the database (who changed what, deleted characters kept) + `npm run audit`
- [x] Email sender: Brevo account, connected to Supabase (SMTP)
- [x] Verify / Reset password email designs written (`supabase/templates/`)
- [x] Email designs pasted and link addresses set in Supabase
- [x] End-to-end test: sign up → Verify email arrived (inbox) → logged in
- [ ] End-to-end test: reset password by email
- [ ] Verify email subject: set to "Verify your email for Character Forge" in Supabase
- [x] Sign-up page (display name, email, password ≥ 8 characters)
- [x] "Check your email" screen with Resend (60 s wait) and "Use a different email"
- [x] Verify link logs in and lands on *My characters* with a welcome
- [x] Expired / used link: plain message + "Send a new link"
- [x] Forgot password → email → choose a new password
- [x] Change password while logged in (⋯ → Name and password)
- [x] Edit display name
- [ ] Don't keep accounts whose email was never verified: script ready (2026-11-24) `supabase/migrations/20261124_unverified_cleanup.sql` removes the one waiting account and every night deletes accounts still unverified 3 days after sign-up (never one that owns characters or sessions); the sign-up screen says so. Tick when the SQL has run. Was: Don't keep accounts whose email was never verified (a mistyped email left a dead "The man" account
      on 2026-11-17). Supabase always makes the login at sign-up, so: make the profile only once the
      email is verified, and remove unverified sign-ups automatically after a day
- [ ] Offline copy + sync when back online (keep both if changed on two devices)
- [x] Character portraits: add / change / remove, crop in a circle, shrink before upload
- [x] Portrait shown everywhere the crest appears; included in JSON export

## 4. Publish + online feedback
- [x] Host-a-session picker: only D&D 5e 2014, others "Coming soon"
- [x] New-character picker: only D&D 5e 2014, others "Coming soon"
- [x] Import of other rule sets refused with a plain message
- [ ] One setting per rule set to switch it back on later
- [x] Feedback saved online (database + screenshot storage)
- [x] Feedback records the last ~50 steps, the screen, the open character, errors, device
- [x] "Also sends: … / Show details" under the note
- [x] Feedback works on the login page too (with an optional name)
- [x] Admin list of all feedback with open / fixed; senders see "Fixed: …"
- [x] `npm run feedback:pull` + `npm run feedback:fix` for the "fix the feedback" workflow
- [x] Feedback records page, window size, browser, skin
- [x] `netlify.toml`
- [x] `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` added in Netlify
- [x] Pushed to GitHub (2026-11-16); live at https://character-forge-dnd.netlify.app (login checked)
- [x] Moved to Cloudflare Pages (2026-11-17, Netlify's free plan = ~20 deploys a month): https://character-forge-d8q.pages.dev · same two `VITE_SUPABASE_*` variables + `NODE_VERSION=22` there · Supabase Site URL + Redirect URLs updated · the Netlify address forwards to the new one (`netlify.toml`) · checked live with the test account
- [ ] Check the live site on a real phone and desktop

## 5. Table card
- [x] `tableCard` for D&D 5e 2014 (AC, HP, speed, initiative, passives, spell DC, resistances)
- [x] Shown on the host's party cards (worked out from the session copy, so it's always current)

## 6. Host / join / manage sessions
- [x] Database: `sessions` + `session_members` tables, security rules, join/swap/roster functions
- [x] Sessions section in the library sidebar (Host, Join, active sessions, Past sessions)
- [x] Host a session: name, rules (others "Coming soon"), allowed books → invite code + link (copy / share)
- [x] Join with a code or link (the link is remembered through login, with a hint on the login page)
- [x] Character picker: eligible vs greyed with the reason (rules / books) + Books tip
- [x] Session copy of the character on join (D2)
- [x] Version dropdown on the sheet: "My character" + one per session (D2; removed 2026-11-22, back as per-session versions 2026-11-24, see the top)
- [x] Session note on the sheet ("Playing in …") and "In <session>" tag on library cards
- [x] Player session page: name, rules, who's playing (summary only, D4), Open sheet
- [x] Host session page: invite code, who's playing (name + player)
- [x] Host menu: new code, lock / unlock joining, rename, add books, end / reopen, delete
- [x] Host removes a player; player leaves
- [x] Tested with two accounts: join by link, session copy separate, host sees player, lock, players can't read the code, leave, delete
- [ ] Try in the browser: create a new character for a session (built, not yet clicked through)
- [ ] Try in the browser: swap character, rename, add books, end session, new code (built, not yet clicked through)
- [ ] Check the session page in Dark / Parchment and on a real phone

## 7. Party tools (host)
- [x] Party tab: every member's table card, HP bar, conditions
- [x] Open a member's full sheet, read-only (D3)
- [x] Host changes in-play state: damage + type (halved when resistant, blocked when immune), healing, temp HP, conditions, exhaustion, reset; "What happened" log (D3)
- [x] Player sees those changes on their session version ("In <session> · set by your DM"), refreshed every 20 s
- [x] Award a level (one player or everyone) → gold "Level up ready" to-do; clears once the player levels up
- [x] Private host notes (autosave)
- [x] Notes in tabs (4.8): rename, colour, drag to reorder, duplicate, export, delete asks first, search, toolbar (size, bold, italic, underline, highlight, colours, bullet + tick lists); old notes became "Notes 1" (tested locally, PC + phone, all skins)
- [x] Tested: host test account + your account in the background (you weren't logged out); players can't change HP

## 8. Lookup (host)
- [x] One search box for monsters, spells, conditions (Lookup tab opens first for the host)
- [x] Monster card: CR, AC, HP, speed, then Weak to / Resists / Immune to chips, then 1–4 key traits
- [x] "Full stat block" one tap away
- [x] Monster filters: CR range, creature type
- [x] Spells (SRD, every level) with "What it does"; conditions + exhaustion in plain words
- [x] Favorites and Recently viewed (saved in this browser for now)
- [x] "Only you see this" (lock line) on every host tab: Lookup, Party, Encounters, Notes, and the fight
- [x] Browse monsters without typing (challenge / type / place / sort), an icon per monster (game-icons.net), monster page beside the list on PC (full page on phone): numbers, At the table, stat block with Roll buttons, Monster Manual page, + Add to an encounter, your own picture (⋯ → Add a picture)
- [x] Session side panel folds to a thin strip on PC
- [x] Main page: "Your sessions" cards at the top (hosting / playing, players, last activity) · Sessions page: All / Hosting / Playing, Active / Ended, sort by last activity / newest / name
- [x] Browse spells by level / class (Spells chip: level chips + class menu, spell page beside the list)
- [x] Spell names inside a stat block open that spell (4.9: spells as their own section, cards with dice)
- [x] Change a monster's spells on the session Lookup (builds: save, rename, delete; ⚠ ↑/↓ outside the book's rule), add a build to encounters from the monster page
- [x] Spells in the fight: own box inside the expanded monster, slots per monster, Cast uses a slot
- [ ] Environment filter; favorites saved to the account (any device)

## 9. Encounters
- [x] Encounters tab for the host (players never see it; enforced in the database)
- [x] Builder: search monsters, add, set counts, stat block on tap, notes
- [x] Difficulty for this party, live (2014 XP thresholds: Easy / Medium / Hard / Deadly), with a meter
- [x] Total XP, XP per player, adjusted XP with the group multiplier (shifted for small / big parties)
- [x] Plan for a party before anyone joins (players × level)
- [x] Saved encounters per session: list with difficulty, open to edit, delete
- [x] Tests for the maths (DMG examples) · browser test on desktop and phone
- [x] "Add to encounter" straight from a Lookup monster card
- [x] Suggest an encounter: pick Easy / Medium / Hard / Deadly + optional creature type and place; lands exactly on that difficulty for this party; "Try another"; opens in the builder to change and save
- [x] Suggestions keep groups to one creature type most of the time; tests for every difficulty

## 10. Polish (every screen, every size)
- [x] Phone: sidebar becomes a compact top bar (sheet, library, session page) so the Sheet tab is reachable right away
- [x] Creation: "the character so far" panel on the left in every skin, open on PC (Hero: a wider sidebar), folded on phones; nothing spills out of its box (2026-11-17, tester feedback)
- [x] Carrying limit enforced (Strength × 15, doubled by Powerful Build): Add, custom items, quantities and coins stop at it and say why (2026-11-17)
- [x] Class hexagon chart draws in Safari (2026-11-17)
- [x] Creation on phones (every skin): one slim bar (back · step N of 9 · HP/AC opens the character as a sheet · ⋯ steps and skin), one tap picks a class and opens its chart, "Continue with …" folds the list; Back is an arrow, Next names the next step; charts shrink to fit (2026-11-17)
- [x] No "Just changed" pop-up on the class step (2026-11-17)
- [x] Greek everywhere you type: fonts on screen, PDF sheet (Noto fonts when needed), file names, accent-free note search, invite codes from a Greek keyboard (2026-11-21)
- [ ] Screen-size check at 375 / 768 / 1280 / 1920 px in Hero, Dark, Parchment
- [ ] Check on a real phone (iPhone Safari, Android Chrome)
- [ ] Hover cards and previews open by tap
- [ ] Touch targets ≥ 44 px everywhere
- [ ] Install to home screen (PWA), app icon, opens full screen

## 11. Combat tracker
- [x] Start from a saved encounter ("Run this fight"); a fight in progress shows "Continue the fight" on the Encounters tab
- [ ] Start from scratch (no saved encounter)
- [x] Initiative: monsters rolled (one roll per kind), players type their roll (bonus shown), or "Roll for the players"; reroll; leave someone out
- [x] Turn order, "Now" marker, Next turn, round counter, Back one turn; ties: higher bonus, then players first
- [x] Damage / healing / temp HP, HP bars; monsters at 0 HP are "Down" and skipped; players at 0 HP get a death-save tip
- [x] Monster resistances / immunities / vulnerabilities from the stat block (asks when it says "nonmagical")
- [x] Concentration tip after damage (Con save DC)
- [x] Players' HP and conditions go to their sheet (they see their own); monsters' stay with the host
- [x] Numbered monster copies with separate HP
- [x] Conditions per creature
- [ ] Condition durations ("until the end of its next turn")
- [x] Add someone mid-fight (NPC, reinforcements, a player who joined late); change initiative mid-fight
- [x] End fight: rounds, defeated monsters, XP total and per player
- [x] Stat block inside the fight: tap a monster → "Stat block" → roll its attacks, damage, saves, checks and HP; stays open for the next monster of the same kind
- [x] Suggested loot (our own simple scheme): coins by challenge rating on the monster page and the Fight over screen; animals, oozes, plants, constructs, elementals and mindless creatures carry none; once in a while (2–15% per fight) an SRD magic item, rarer with tougher monsters; Roll again; total + share per player
- [ ] Hand out the loot after a fight: pick who gets which coins / item, straight into their character's inventory
- [x] Survives a page refresh / another device (saved on the encounter, `encounters.combat`)
- [x] Tests (turn order, skipping, ties, XP, resistances) · browser test at 375 / 768 / 1280 / 1920

## 12. Dice, items and the Wiki (requirements 4.5, 4.5a, 4.6, 4.7; mockups: "Dice and Items" canvas)
- [x] 3D physics dice drawn by the app (d4, d6, d8, d10, d12, d20, d100 as two d10s); they fade 2 s after landing (`src/dice/engine.ts`)
- [x] Result window: big total, how it was worked out, damage type, Critical / Natural 1, "Half on a save", Roll again; stays ~8 s, held on hover/touch/focus (`components/Dice.tsx`)
- [x] Monster rolls: to hit, damage, recharge, saves, checks, initiative and hit points are tappable in every stat block (`dice/rollText.ts`)
- [x] Player rolls on the Sheet: abilities, saves, skills, initiative, attacks (to hit + damage, two-handed); bonus added and named (`dnd5e/rollSpecs.ts`)
- [x] Class dice on the Sheet: Hit Die, Second Wind, Superiority Die, Sneak Attack, Bardic Inspiration, Divine Smite, Deflect Missiles, Colossus Slayer, Wrath of the Storm, Radiance of the Dawn, Balm of Peace, Wild Magic Surge (`rollSpecs.classRolls`)
- [x] Next roll: Normal / Advantage / Disadvantage (two d20s, the dropped one greyed; back to Normal after)
- [x] Free roller: d4 to d100 with counters, Throw (PC popover, phone bottom panel)
- [x] Reduced motion: dice appear already landed (not checked in a browser yet)
- [x] Items browse: all SRD 5.1 items (PHB equipment + DMG magic items, 474, `public/srd-items.json`), search + filters (kind, magic, rarity, attunement, sort), item page with dice chips, "Add to a character"
- [x] Items from Xanathar's (48) and Tasha's (61, +1/+2/+3 versions each) in our own words (`src/bookItems.ts`), Book filter
- [x] Dungeon Master's Guide items that aren't in the SRD (33 items, ~50 entries with +1/+2/+3 and the bard instruments), from the user's DMG
- [x] Quips under rolls: natural 1s and 20s, monster recharges; rare ones on 12% of rolls (`src/dice/quips.ts`)
- [x] Everything the app uses is saved in it: SRD monsters, spells and items (`public/srd-*.json`), fonts (`public/fonts`); only Supabase is online
- [x] Equipped (Worn) / Attuned on inventory items (max 3 attuned); equipped items change AC, attacks, damage, saves, checks, scores, spell attack/DC; named in the AC note and the dice window; existing characters keep their numbers (`dnd5e/magicItems.ts`)
- [ ] Hover cards on the Sheet numbers that list the items behind them
- [x] Wiki on the main page: Spells, Monsters, Items, Classes and subclasses, Races, Backgrounds, Feats, Rules and conditions; one search; same pages as session Lookup (minus session actions); "Add to a character" for items and spells (`components/Wiki.tsx`)
- [x] Phone: ☰ slide-in menu on the main pages (My characters, Sessions, Wiki and its sections); not inside a character

## 13. Player QA fixes (2026-11-22, from the Claude-in-Chrome player run)
- [x] Your own tracker: HP in the sidebar (damage with type/resistance, heal, temp), conditions, exhaustion, concentration, death saves at 0 HP; private, not sent to sessions
- [x] Trackers for limited-use features (class, subclass, race, feats), Hit Dice, Short rest (spend Hit Dice: roll or type) and Long rest
- [x] Session copies follow the character; the version picker is gone (rework later); the player's session page shows the DM's state read-only
- [x] Joining: "Use the same character" or "Join with a copy"; the DM sets the session's level (host form; later under the session name); a different level becomes a Level up / Lower suggestion
- [x] Session name and level edit in place in the side panel (click the name; the level picker below it); "Name and level" left the ⋯ menu (2026-11-22)
- [x] Spell rolls on the character: each spell's attack and damage/healing dice are gold chips on the Spells tab (row and open text; "+ mod" uses the casting modifier; fire in orange; "half on a save" shown), and the Spell attack numbers on the Sheet and Spells tab roll (2026-11-22; `spellDiceBits`/`spellAttackRoll` in `dnd5e/rollSpecs.ts`). Not yet: casting with a slot, upcast dice
- [x] Wiki / Lookup spell list adds the 90 2014 book spells the SRD leaves out (Chromatic Orb, Hex, Toll the Dead, Mind Sliver…) from the characters' spell data, with a "Book" line; 409 spells (2026-11-22; `withBookSpells` in `src/lookup.ts`). Their text is the short write-up, no "At higher levels" yet
- [x] Wiki / Lookup spell pages roll: dice in the text and "At higher levels" are gold chips; each reads its sentence (fire damage in orange, "half on a save" line, healing, temporary hit points, a plain roll like Bless's d4) (2026-11-22; `spellTextRolls` in `src/dice/rollText.ts`)
- [x] Equipment step: Next puts the picked kit (or gold) in; no equipment at level 1 is a to-do
- [x] Spells tab right after Sheet on characters (2026-11-23, feedback)
- [x] Wiki / Lookup on phones: searching (or picking a filter chip) while a spell, monster, item or entry is open closes it so the results show; on wide screens the page stays beside the list (2026-11-23, feedback; `pageHidesList` in `Lookup.tsx`)
- [x] Attacks on phones: the name on its own line, the roll buttons under it, the same for every attack (2026-11-23, feedback)
- [x] Full spell text (2026-11-23, feedback; book text now allowed by the user): all 254 2014 spells in the app, on the character's Spells tab and in the Wiki: every paragraph, "At Higher Levels", tables (Chaos Bolt, Summon Lesser Demons) and stat blocks (Tiny Servant, Summon Beast/Fey/Shadowspawn/Undead), with the book line ("Xanathar's Guide to Everything, page 151"; PHB pages unknown: the scan lacks ~28 pages). `public/spell-text-2014.json`, made by `scripts/spelltext.py` + `spelltextclean.py` + `spelltext-fixes.json`
- [x] Monster pages: "Spells with no effect" (2026-11-23, feedback on the Wight and Sleep): 44 spell rules from the spells' own text (Sleep: undead and charm-immune; healing: undead and constructs; humanoid / beast only; Intelligence limits; no language; shapechangers; Power Word hit point limits) plus the condition-immunity rule, grouped by reason (`src/spellImmunity.ts`); under a line, "Works only in part" (Wrathful Smite, Phantasmal Killer, Thunderous Smite… where the immunity removes one effect); every spell name opens the spell, "‹ Back" returns to the monster
- [x] Every Wiki entry has its book and page (2026-11-24): classes and subclasses, races and subraces, backgrounds, feats, conditions, rule pages, items (`src/data/wikiRefs.json`, `scripts/wikirefs.py`), SRD spells (`public/spell-pages-2014.json`), all 322 monsters (`scripts/mm-pages-fill.py` filled the 33 missing). Found in the extracted books (PHB index, chapter headings), 894 entries, the doubtful ones checked on the page
- [x] Skills step shows the real weapon / armor / tool proficiencies; a hill dwarf can take the warhammer; the dwarf's tool is asked (and a to-do until picked)
- [x] Every search forgives typos (2026-11-29): Wiki, Lookup (monsters, spells, conditions), items, encounter "Add a monster", monster spell swaps, character spell lists (all rule sets), session notes (count + jump to the match). Exact matches show as before; only when there are none, the closest typo matches show, name matches first ("gobiln" → Goblin, "majic missle" → Magic Missile, "flame tounge" → Flame Tongue). `src/search.ts`, tests `search.test.ts`

## 14. Chrome QA fixes (2026-12-10, from the Claude-in-Chrome run)

- [x] A skipped Ability Score Improvement adds nothing until chosen ("Not chosen yet" on its card, "keep this one")
- [x] A multiclass caster's Sheet shows each casting class's spell save DC and attack (also the session card, PDF, table rolls)
- [x] Multiclass Hit Dice show each size ("5d10 + 5d6, +2 each"); a short rest picks which die to spend
- [x] Monster tokens get their darkvision from the stat block
- [x] Workshop walls reach the session map as thin walls on the grid lines (block moves and sight; migration `20261211_board_walls.sql`, run 2026-12-10)
- [x] Tool panels open between the board's toolbar and the map, gliding (the toolbar doesn't move); a new area starts unlabelled and shows at once; Escape lets go of a picked token or area, then closes the tool
- [x] "Put them on the map" skips fallen monsters; End fight asks in the app's own window
- [x] A skill granted twice is flagged on the Skills tab, with the class's skills to swap; typed ability scores stay 3–18
- [ ] Painting walls quickly leaves gaps; Wiki blank for ~3 s
- [ ] Picking a token adds its choices to the board's toolbar, which can wrap to a second row and push the map down
- [ ] Phones: long names past the character card; the level table wider than its card

## Later
- [ ] **Make the app feel "alive"** (user, 2026-12-09, comparing with dividethatbill.com): input feedback, one ambient motion per screen, staggered entrances, a voice in empty states, class/race theming. Analysis and plan in `docs/alive-plan.md`; the picks are built (2026-12-22, see Waiting for your check); the second round (hover, more life) is built too. The Settings page with the Dark backgrounds is built (2026-12-22). Maybe later: sounds, feet or metres, delete account, change email.
- [ ] **Class lore and "feel" at creation** (user, 2026-12-04): a bit more lore for each class and a stronger sense of who the character will be while choosing a class (and probably subclass) at creation. From the class chapters of the PHB, Xanathar's and Tasha's (the user's books); keep it calm: a short taste up front, more one step away. Planned 2026-12-09 in `docs/lore-plan.md`. Done 2026-12-09 (approved mockup): PHB race + class lore in `public/lore-2014.json` (`scripts/lore_phb.py`, test `src/lore.test.ts`), shown as a scene + "Meet the X" chips on the class step, a heritage card (quote, chips, subrace line, names) on the race step, "Suggest a name" + the class's "Creating a …" questions on Details, and Lore rows on the Wiki class/race pages (`src/lore.ts`, `components/Lore.tsx`, `dnd5e/components/Heritage.tsx`, `DetailsLore.tsx`; browser check `node scripts/qa-lore-ui.mjs [light] [phone]`). Class pictures done 2026-12-09 (user: classes only for now; races have none): the class step shows tinted line icons (`public/class-icons/`, game-icons.net, CC BY 3.0, credited under the class list); the Wiki class list and page header use the same icons instead of the generic shield (the book crops from `scripts/classart.py` → `public/class-art/` are unused for now). Next: heritage ring/mark on the Crest, sheet-sidebar and level-up sparks, Monster Manual lore (descriptions, group intros, lair actions, regional effects), pictures (ask first)
- [ ] Maybe: point out beginner-friendly classes in the class list (Barbarian, Cleric, Fighter, Paladin, Rogue: "For beginners: Easy" in `data2014/profiles.ts`). Tried as a green tag on each card on 2026-11-17 and removed (too much clutter for 5 of 13 cards); a single "Tip ·" line above the list was the other idea. Today it shows only in the class details ("For beginners").
- [ ] Monster pictures (started 2026-11-29): 216 of 322 SRD monsters cut from the Monster Manual scan into `reference/monster-art/` (open `index.html` there to inspect; `scripts/mmart.py`, boxes in `_work/map.txt`); 92 of the other 106 have a candidate on the Forgotten Realms Wiki (links only, `web/sources.json`, `scripts/mmart_web.py`); 14 have nothing. Text removal (`scripts/mmclean.py`, samples: https://claude.ai/artifact/YRUSTzVuzmnbRY5XomsXRV). User's choices 2026-11-29: stat-block boxes blend into the parchment; decorated first letters and quote notes are removed; other art on the page (sketches, neighbouring monsters) is removed; edges fade into the app background. Automatic text pass done on all 216 (`python -I scripts/mmclean.py all reference/monster-art` → `clean/`). The wiki pictures: headless Chrome is stopped by a Cloudflare check too (`scripts/mmart_browser.mjs`), so the user saves them by hand into `web/` later (names in `index.html`; a saved one replaces the public-domain one). For now 68 animals have a public-domain picture from Wikimedia Commons (old plates and paintings; `scripts/mmart_pd.py`, `pd/sources.json` with artist and licence; Commons only allows its standard thumbnail sizes for scripts, 1280 px is used); kept unaltered, since the text removal stripes engravings. In the app since 2026-11-29 (user: "Use the images to the monsters pages"): 284 monsters show their picture in the monster page header, fading on all sides (right side on computers, on top on phones); `python -I scripts/mmart_app.py` copies `clean/` → `public/monster-art/` (900 px, 14.7 MB) + `src/data/monsterArt.json`; the DM's own picture still replaces it. Hand fixes done 2026-11-29 for 111 pictures (`reference/monster-art/_work/fix.txt`: erase / poly / wipe / crop per slug, applied by `mmclean.py all`). Still to do: the 38 with no picture
- [ ] Search inside abilities
- [ ] Custom monsters
- [ ] Ask before joining, hand hosting to another member, guest party members
- [ ] Shared notes for players, live turn order on players' phones
- [x] **Map builder in the app (beta), 2026-12-02:** main menu "Workshop" (Beta tag) lists the account's maps (preview, size, items, ⋯ Duplicate / Delete); "+ New map" and a map open the builder full screen (`public/map-builder/`, from `node scripts/mapicons/sprites.mjs --app`); saved to the account as you edit (table `maps` + private `maps` bucket for the painted ground, migration `20261202_maps.sql`, run by the user). Checks: `node scripts/qa-workshop.mjs` (save, reopen, delete with the test account)
- [ ] **NEXT: Painted mountains** for the map builder (user's pick 2026-12-02): mountain / hill / cliff pictures so big maps read well from far away; cliffs and coastlines as paths. Fog, map notes and encounter monsters wait for the live board (user, 2026-12-02)
- [ ] **Map builder** — full state, decisions and next steps in `docs/map-builder.md`. Draw or put together battle maps (user, 2026-11-29). Decided with the user 2026-11-29: battle maps AND world maps (separate, not linked); paint on a grid, upload a picture and line a grid up on it, ready rooms (templates); world maps = parchment backdrop painted with a brush and a material (grass, water, mountains…); generator presets Continent / Islands / Region / Wilderness; assets: houses in several styles, many kinds of tree, and any item scattered at random over a drawn area, thick to thin (gradient); grid can be hidden, scale adjustable; first version also has fog (hidden areas), notes pinned on the map (DM-only), monsters placed from an encounter. Maps live in a new account section (working name "Workshop", where ideas will go later too) and can be used in sessions. Mockup: https://claude.ai/artifact/WYm3C3DZRkmu221hY5RszZ. Public-domain map symbols to choose from (2026-11-29): `reference/map-symbols/index.html` (~3000 CC0 symbols: K.M. Alexander's Müller, Myer, Homann, de Fer, Walser, Hyacinth sets, Kenney's Cartography Pack, OpenClipart RPG map symbols; `scripts/mapsym_freesvg.py`, `scripts/mapsym_index.py`); the user marks picks there and pastes the list. The user wanted coloured icons, from above and at an angle, in several styles (2026-11-29): a generator `scripts/mapicons/` (gen.js builds houses, big houses, church, keep, windmill, tower, well, tent, trees, bushes, rocks in 3D with seeded variety; render.mjs draws each from above and at an angle in 4 styles: painted, toon outlined, flat low-poly, ink on parchment, plus a "realistic" style (`real.js`: textures with relief, timber framing, windows with shutters, stone base, soft shadows) drawn for samples so far: cottage, house, manor, church, well, oak, pine; then (user: "lacks character, compared to kenney") Kenney's CC0 3D kits rendered ourselves (`kenney.js`: houses put together from Fantasy Town Kit wall/roof pieces, whole models for windmill, watermill, towers, stalls, carts, fountains, siege engines, crypts, ~15 trees, bushes, rocks; palettes repaint Kenney's palette picture: red tile, thatch, slate, Kenney's own, and a "natural" one by colour for the other kits; Nature Kit materials repainted by name) in 3 views: straight above, tilted (~60°), angle; (2026-11-29, user: "keep painted for now… complete 1 style first") painted battle-map set: 58 items / 111 versions (buildings, trees, nature, props, furniture, fences and walls; new props in gen.js PROPS) drawn from above at true scale (1 square = 5 ft) in 8 turns with correct shadows (`scripts/mapicons/sprites.mjs` → `reference/map-symbols/builder/assets*.js`); demo builder `reference/map-symbols/builder/index.html`: ground brush (10 painted grounds, soft edge, Shift+drag rectangles), place with ghost + natural variety, rotate (R/Q, Shift+wheel, handle), scatter brush with mixes, line tool for fences/walls/doors, eraser brush, ruler (feet + squares), select/box/move/duplicate/copy-paste/nudge/versions/layers with lock, undo/redo incl. painting, 6 generators (forest clearing, village, camp, graveyard, river crossing, tavern) with shuffle, autosave, save/open file, PNG export at 70 px a square; 2026-11-30 (user's notes): no Generate button — New map offers blank or a gallery of ready maps; grid set while editing (on/off + feet per square); path builder (bands from the edge in, soft edges, things along the edges, editable points); resize selected items; scatter mix with share bars and versions; ready maps in Small / Medium / Large (10 each; large = a whole session's land, e.g. a walled city, 3 villages, mountains, sea), big maps up to 3,000 ft; (2026-11-30, user's notes) shortcuts by key position (Greek layout), keys shown on the tools, N / F1 / Ctrl+S / Ctrl+O / Ctrl+E (Ctrl+N impossible in a browser), grid size as a bar, zoom out until any map fits, big-map speed (whole-map picture when zoomed out), scroll or Alt+scroll = size of the selection or the item to place, Shift+scroll = turn. **Stopped here 2026-11-30, waiting on the user's verdict; where we stopped: `docs/map-builder.md` §0**; gallery.py) → `reference/map-symbols/coloured.html`, with ready-made coloured CC0 Kenney packs (`scripts/mapsym_kenney.py`) for comparison
- [ ] Live playable board: the map shared in a session, tokens for characters and monsters that players and the DM move live (user, 2026-11-29). **Plan and status: `docs/maps-in-sessions.md`** (2026-12-10: first part built, see Waiting for your check)
- [ ] Other rule sets (D&D 2024, 3.5, Pathfinder 2e)
- [ ] **Code health** (user, 2026-12-09: "the project will become too tangled"). Findings and order in `docs/code-health.md`:
  - [x] 1. Rules engine split into parts, ready for multiclassing (2026-12-09; same 793 sheets before and after, `scripts/derive-snapshot.ts`)
  - [x] 2. `styles.css` split into one file per feature in `src/styles/` (2026-12-09)
  - [x] 3. Smaller download (2026-12-09): screens load when opened, 3.5 / Pathfinder only when used; first download 573 → 360 KB compressed (`node scripts/bundle-size.mjs`); browser check on a production build `node scripts/qa-lazy.mjs` passed
  - [x] 4. Versioned save migrations (2026-12-09): `systems/dnd5e/migrations.ts`, schema 3
  - [ ] 5. Housekeeping: CLAUDE.md trimmed (tests in the deploy and the package.json description done 2026-12-09)
- [x] **Levels 6–10 for all 13 classes** (user, 2026-12-03; all 20 tasks done the same day, not on the live site yet). Every class's progress from the books and the plan: `docs/levels-6-10.md`. Tasks, in order:
  - [x] 1. (2026-12-03, `data2014/tables.ts` + `tables2014.test.ts`) Class tables for 6–10 confirmed on the page images (slots, spells known, cantrips, ki, rages, sneak attack, invocations, sorcery points, Artificer / Eldritch Knight / Arcane Trickster tables, subclass spell tables)
  - [x] 2. (2026-12-03, `levels610.test.ts`, `scripts/qa-levels.mjs`) Engine to level 10 (max level, slots, PB +4 at 9, HP, level up / down, session level and Award a level up to 10)
  - [x] 3. (2026-12-03, 107 spells + 3 missing 3rd-level ones; `spells45.test.ts`, `scripts/qa-spells45.mjs`) 4th- and 5th-level spells (PHB, Xanathar's, Tasha's): data, class lists, full text, Wiki, list checks
  - [x] 4. (2026-12-03) Shared choices: ASI or feat at 6 / 8 / 10, Expertise, versatility swaps, more spells known, Magical Secrets (any class's list)
  - [x] 5. Barbarian · [x] 6. Bard · [x] 7. Cleric · [x] 8. Druid · [x] 9. Fighter · [x] 10. Monk · [x] 11. Paladin · [x] 12. Ranger · [x] 13. Rogue · [x] 14. Sorcerer · [x] 15. Warlock · [x] 16. Wizard · [x] 17. Artificer (all 2026-12-03; class features, every subclass, new choices; `data2014/features610.ts`, `levels610.test.ts`, `scripts/qa-classes610.mjs`)
  - [x] 18. (2026-12-03) In play: trackers and roll chips for everything new
  - [x] 19. (2026-12-03) Progression tab to 10 (rows 6–10, level-up stories, the final-level story moves from 5 to 10)
  - [x] 20. (2026-12-03, `levels10golden.test.ts`, `scripts/qa-tree610.mjs`) Book checks, golden tests at level 10, browser round on PC and phone
- [x] (2026-12-26, `docs/levels-11-20.md`, `features1120.test.ts`, `scripts/qa-levels20.mjs`) Levels 11–20, 6th–9th-level spells
- [x] **Multiclassing** (user, 2026-12-03; built 2026-12-10; the DM can allow / not allow it per session, default allow). Plan and status: `docs/multiclassing.md`. Tasks:
  - [x] 0. (2026-12-09) Groundwork: the rules engine split into parts that take the class as a `ClassView`, with the character level kept apart from the class level (`docs/code-health.md` §1)
  - [x] 1. (2026-12-10, `data2014/multiclass.ts`) Book tables (Multiclass Spellcaster, prerequisites, proficiencies)
  - [x] 2. (2026-12-10, `multiclass.ts`) Data model (`classOrder`, `multi`)
  - [x] 3. (2026-12-10) Engine: HP, Hit Dice, proficiencies, features, special cases, ASIs
  - [x] 4. (2026-12-10) Engine: spellcasting per class, shared slots, pact slots
  - [x] 5. (2026-12-10, `resources.ts`, `rollSpecs.ts`) Trackers and roll chips per class (Channel Divinity: the most uses of one class)
  - [x] 6. (2026-12-10, `components/ClassChoice.tsx`) Level up: "Which class?" with prerequisites; the gains and numbers follow the pick; level down takes the last level off its class
  - [x] 7. (2026-12-10) The new class's choices and to-dos, in its own cards
  - [x] 8. (2026-12-10, `components/ClassCards.tsx`) Class tab one part per class, hero / library / roster line "Fighter 4 / Rogue 1"
  - [x] 9. (2026-12-10) Progression tab: one tree per class
  - [x] 10. (2026-12-10) Session setting: allow / not allow (migration `20261210_allow_multiclass.sql`, run by the user 2026-12-10; host switch, level-up filter, join check; `scripts/qa-multiclass-session.mjs`)
  - [x] 11. (2026-12-10) PDF and Sheet list every class; the Wiki already has the PHB multiclassing pages
  - [x] 12. (2026-12-10, `multiclass.test.ts`, `scripts/qa-multiclass.mjs`) Golden tests (the book's examples) and a PC + phone round
- [ ] **The Wiki: everything from the books, filterable by book** (user, 2026-12-03). Plan: `docs/wiki-complete.md`. Tasks:
  - [x] 1. (2026-12-04; `wikiBooks.ts`, `components/BookChips.tsx`, `wikiBooks.test.ts`, `scripts/qa-wikibooks.mjs`) Book filter in every Wiki section (All · PHB · XGE · TCE · MM · DMG): one row of chips with counts, only the books a section has, remembered per section; Items' old book filter (under More filters) replaced by it
  - [x] 2. (2026-12-04; `data2014/spells69.ts` by `scripts/spells69.py`, `spells69.test.ts`, `scripts/qa-spells69.mjs`) Spells of 6th–9th level from PHB, Xanathar's and Tasha's, with book text: the 31 the SRD lacks (4 PHB, 23 Xanathar's, 4 Tasha's), text and class lists checked on the page images; Wiki only. Trap the Soul is on the PHB wizard list but has no description in the book, so it's left out
  - [x] 3. (2026-12-05) The whole Monster Manual (stat blocks checked on the pages, art and pages): the 111 the SRD lacks
    (Beholder, Mind Flayer, Death Knight, the yuan-ti, the slaadi, the modrons…; 433 monsters in the Wiki), read off the scan, gaps filled
    and words checked against a second reading, hand fixes checked on the page images; with their pages, icons and spell lists
    (`public/mm-monsters.json` by `scripts/mmblocks.py` + `mmocr.py` + `mmparse.py`, `mmparse-fixes.json`; `mmMonsters.test.ts`,
    `scripts/qa-mmmonsters.mjs`); pictures for 107 of them (crops picked by hand, `scripts/mmart-data/`). Left out: the variants inside other entries (Acererak, Mind Flayer
    Arcanist, Poltergeist, Psychic Gray Ooze, Quaggoth Thonot, Rogue Modron, Diseased Giant Rat)
  - [x] 4. (2026-12-04; `public/item-text-2014.json` by `scripts/itemtext.py` + `itemtext-fixes.json`, `src/itemText.ts`, `itemText.test.ts`, `scripts/qa-itemtext.mjs`) Items: the DMG's magic items were already all in (SRD + write-ups); now the book's own text for all 159 Xanathar's, Tasha's and DMG items that had write-ups, tables included (wide ones stack on phones), the long artifacts typed from the pages
  - [x] 5. Classes and subclasses to level 20 in the Wiki (book text). Done 2026-12-07 for all 126 sections: the class tables
    1–20 for all 13 classes (typed off the pages, `src/data/classTables.json`), the class features 1–20 of the 12 PHB classes, all
    101 subclasses and Tasha's optional features for all 12 classes, each checked against a second reading of its pages
    (`scripts/classtext.py`, `classtext-fixes.json`; `classText.test.ts`, `classTables.test.ts`, `scripts/qa-classtext.mjs`). The warlock's Eldritch Invocations and the artificer's infusions are in too (`scripts/optlists.py`)
  - [x] 6. (2026-12-05; `public/wiki-text-2014.json` by `scripts/entrytext.py` + `entrytext-fixes.json`, `src/wikiText.ts`, `wikiText.test.ts`, `scripts/qa-wikitext.mjs`) Races, backgrounds and feats with full book text: 72 feats, 11 races (traits and subraces; the lore pages not yet), 18 backgrounds (feature, d-tables folded under "Suggested characteristics")
  - [x] 7. (2026-12-07; `scripts/rulebook.py`, `docs/wiki-complete.md` task 7 split, `scripts/qa-rules.mjs`) Rules chapters: 129 pages with the book's text, from PHB ch. 4-10 and appendix, Xanathar's ch. 2 rules and tools, Tasha's origin changes, DMG optional rules (+ Firearms, Explosives, Alien Technology typed from the page images 2026-12-08, `rulebook_dmg_typed.py`)
  - [ ] 7.11 (Claude re-read all three against 300-dpi crops of the scan 2026-12-08: text, numbers and tables match.) User proofreads the 3 typed DMG pages (Firearms, Explosives, Alien Technology; DMG pp. 267–268) in the Wiki → Rules → Optional Rules (DMG) against the scan; fixes go in `scripts/rulebook_dmg_typed.py`, then `python scripts/rulebook.py --write`
  - [x] 8. (all parts done 2026-12-09) DM material (DMG traps, diseases, poisons, madness, downtime, treasure; Xanathar's DM tools; Tasha's puzzles, sidekicks) — planned 2026-12-08 (`docs/wiki-complete.md` "Task 8 plan"), about 185 pages, order 8.3 → 8.1 → 8.2 → 8.6 → 8.7 → 8.4 → 8.5
    - [x] 8.3 (2026-12-08, 26 pages; `docs/wiki-complete.md` "Task 8 status") DMG running the game (Table Rules, Ability Scores, Exploration, Social, Objects, Chases, Siege, Diseases, Poisons, Madness, XP; pp. 235-262)
    - [x] 8.1 (2026-12-08, 29 pages) DMG adventure environments (dungeons, wilderness, survival, settlements, unusual environments, traps; pp. 99-124)
    - [x] 8.2 (2026-12-08, 14 + about 50 pages; pp. 125-131 and the treasure tables typed from the page images, see "Task 8 status") DMG between adventures + treasure (downtime, expenses, random treasure tables, other rewards; pp. 125-134, 227-232)
    - [x] 8.6 (2026-12-08, 47 pages: 283 Rules pages in all; see "Task 8 status") Xanathar's DM tools: encounter building, quick matchups, the 42 random encounter tables by terrain (11 pages), traps (simple and complex), rivals, all downtime activities with their tables, awarding magic items, the magic item tables (pp. 140-145), Appendix A shared campaigns, Appendix B names (55 d100 lists). Text from `XGE.full.txt`; tables typed from the page images or read from the OCR boxes and checked (every d100 table runs 01 to 00)
    - [x] 8.7 (2026-12-08, 50 pages: 333 Rules pages in all; see "Task 8 status") Tasha's DM tools: the 8 group patrons with their tables (pp. 83-103), session zero, sidekicks (Expert / Spellcaster / Warrior with level tables), parleying (14 tables), the 7 supernatural regions and 7 magical phenomena with their d100 / d12 / d10 / d8 tables (Juvenile Mimic stat block), natural hazards, 13 puzzles and the text handouts. Text from `TCE.full.txt`; ranges and a few rows checked on the page images. Not in the Wiki: the handout pictures (keys, island map, tiles) and solution diagrams 4.1-4.4. There is no "Magical Contagions" in Tasha's
    - [x] 8.4 (2026-12-08, 24 pages: 357 Rules pages in all; see "Task 8 status") DMG workshop + Appendices A and B (pp. 273-309): creating a monster (quick stats, the 20-step stat block, the Monster Features table, NPC features, monsters with classes), spells, magic items, races, classes (spell points), backgrounds, the random dungeon tables (starting area to dungeon dressing, 35 tables), monsters by environment (11 tables) and by challenge rating. Appendix C (maps) and D (inspiration) are not done. Text from the PDF text layer, tables typed from the page images
    - [x] 8.5 (2026-12-09, 87 pages in 4 chapters: 444 Rules pages in all) Dungeon Master's Guide (DMG), pp. 9-98: worlds, adventures, NPCs (gods, settlements, factions, magic in your world, campaign events, the Calendar of Harptos, the planes, adventure design, encounters, random encounter tables, NPC design, villains, Death domain, Oathbreaker); from the txt copy with the PDF page images where it was garbled. Everything still missing, by book: `docs/wiki-missing.md`
  - [x] 9. Coverage check per book (2026-12-09, second run after 8.5; notes in `docs/wiki-coverage-notes.md`): no spell, monster or item is missing; the leads were OCR halves or other names. `src/coverage.test.ts` keeps the per-book counts from dropping. Follow-up the same day (user: "do them all"): 41 more Rules pages: Tasha's Maneuver Options, Battle Master Builds, Beast Master Companions; PHB Introduction (5 pages) and chapter 1 Step-by-Step Characters (8); DMG Introduction (4); Monster Manual Introduction (19, with the size, hit dice, proficiency bonus and XP tables); 485 Rules pages in all. Left: pictures only.
- [x] Light look = Dark look, in white (user, 2026-12-07; done 2026-12-08; recoloured to beige parchment the same day, option B, because white burned their eyes (`qa-light-parchment.mjs`); tour scripts `qa-light-tour.mjs` / `qa-light-sheet.mjs`; the Progression stage and map builder follow Light since 2026-12-08): make the Parchment skin identical to Dark but light: the same hero sidebar layout, the same menus, the same screens, only the colours differ (no top bar, no different menus). Then the Dark / Light switch (done 2026-12-07, with a cross-fade) swaps nothing but colours, so the whole page can animate smoothly; rename the skin to Light, keep every screen working in both
  - [x] Light look checked (2026-12-08; `scripts/qa-light-more.mjs`, `qa-light-hover.mjs`, `qa-skin-frames.mjs`): host session tabs (Lookup, Party, Encounters, Rolls, Notes), monster page, Class tab with hover preview, Progression tab, PC + phone, no unreadable text found; the Dark ⇄ Light cross-fade recorded frame by frame: the layout never moves, only the colours blend (about 0.45 s)
  - [x] Light look, the leftovers (2026-12-08): the Progression stage is parchment in Light (medallions stay dark like gems on paper; `src/tree.css`), the map builder opens in Light (`?theme=light`, source `scripts/mapicons/builder.html`), pale tints (spell level, item rarity, Wiki page line, "Easy") inked darker, the session name no longer breaks to "TE / ST" on phones (bonus feats moved into the drawer) and the session tabs fit (Notes was cut off; both looks). Checked in Light, PC + phone, with contrast lists: `scripts/qa-light-prog.mjs`, `qa-light-map.mjs`, `qa-light-wiki.mjs` (every Wiki section), `qa-light-rules.mjs`, `qa-light-dialogs.mjs` (library, host/join, wizard, status, books), `qa-light-fx.mjs` (dice, level-up), plus the older tour/sheet/more scripts. Dark by design: the level-up celebration cards and the damage animations (full-screen effects). Not themed: the PDF. Not tested: the player's session page (no second account), real iPhone/Safari
- [ ] **Score breakdowns, the (i) on a number** (built 2026-12-08, user feedback fbmx9gn3963mc: "see the breakdown of a score, e.g. by pressing AC"): a small (i) at the top right of Armor Class, Speed, Prof. Bonus and Hit Points (also in the hero sidebar) opens a card with every part and its source and a total (a bottom sheet on phones; closes with Esc or a tap outside). AC: base armor, magic bonus, Dexterity (and the cap), Defense, shield, items; HP: first-level die, CON, levels 2+ (average or your rolls), subclass / race / Tough, exhaustion; Speed: race, feats, Fast / Unarmored Movement, heavy armor STR penalty, exhaustion; Prof. Bonus: the level ranges. Also fixed: a dwarf's speed no longer drops 10 ft in heavy armor with low STR (the PHB says it isn't reduced). To check: open a few characters, tap each (i), compare with your own sums; then mark the feedback fixed **Second pass 2026-12-09 (user: "do all"; rollable numbers allowed): the same (i) on ability scores (base, race, background, level-ups, feats, items, the cap at 20), initiative, every saving throw (class / Resilient proficiency, Aura of Protection, items) and skill (proficiency and its source, expertise, Jack of All Trades / Remarkable Athlete, items), passive Perception / Insight / Investigation, spell save DC and spell attack, cantrips known / spells prepared or known / spellbook (with the "at least 1" rule and Magical Secrets), each weapon attack (to hit and damage bonus, why there is no proficiency), Unarmed Strike and cantrip attacks, weight carried and carrying capacity, and the size of each pool (spell slots, sorcery points, Rage, Ki, Channel Divinity, Lay on Hands, Superiority / Psionic dice, uses from proficiency or a modifier). To check: tap the (i) on a few of each; then tap the number beside it (it should still roll).
- [ ] **"Your sessions" folds** (2026-12-09, user): the title on My characters is a button with a chevron; folded it shows only the title and count, and it stays folded after a reload (`SessionsStrip`, `scripts/qa-strip-gear.mjs`).
- [ ] **Equipment add-item list in alphabetical order** (2026-12-09, user): with the list focused, typing a letter jumps to the first item that starts with it (the browser's own jump, no search bar). On phones the picker is the phone's own wheel.
- [ ] **Spells tab, Learn list** (2026-12-09, user feedback fbmx8t6x9zvhh, fbmx8s9t19cn3, fbmx8sc8zs04o): a "To choose" bar at the top of the list (sticky on PC) with Cantrips / Known (or Spellbook + Prepared) counters, and each card says "N more to choose" / "all chosen". The uneven rows came from a second `.spell-line` rule meant for the Sheet banner (now `.spell-banner`). Check `node scripts/qa-learn-list.mjs`.
- [ ] **Progression tab froze the page for ~5 s the first time** (2026-12-09, user question): on the default Windows GPU path (D3D11) the tree's one big shader (13 class looks) compiles on the main thread. Now compiled in the background (`programLater`, KHR_parallel_shader_compile, `TreeFx` in `tree/fx.ts`): the tab shows at once, the glow fades in when ready, a level-up story waits for it. Measure with `ANGLE=d3d11 node scripts/qa-progress-time.mjs` (before: one 4.8 s long task; after: none). Possible later: compile only the character's class.
- [ ] **Host / Join buttons on the Sessions page** (2026-12-09, user): the page itself now has Host a session and Join a session at the top, as My characters does (before, they were only in the sidebar, which phones hide in the menu). Check `node scripts/qa-sessions-buttons.mjs`.
- [ ] **Dueling counts** (2026-12-09, found by the new attack cards): +2 damage with a one-handed melee weapon; the card says it counts only while no other weapon is held. Class cantrips now use the sheet's spell attack / save DC (a Rod of the Pact Keeper counted on the spell line but not on the cantrip row).
- [ ] **Actions tab** (built 2026-12-08, plan and status in `docs/actions-tab.md`; user feedback fbmxa856quul2): a tab right after Sheet with what the character can do on a turn: attacks, spells by casting time (cantrips first, five then Show all), class / race / feat actions, bonus actions (Metamagic, Ki options with their costs), reactions, free things (Action Surge, Lucky), boosts (Sneak Attack, Smite, maneuvers), the book's standard actions as chips, and what is always possible (grapple needs a free hand). Uses left come from the same pips as the Sheet; conditions grey options out and say why. No turn tracker, player's sheet only. To check: open it for your own characters (several classes, a condition from the Status line) and say what is missing or wrong; then mark the feedback fixed
- [ ] Natural 1 / natural 20 animations on every d20 roll (attacks, checks, saves), with or without a damage type (user, 2026-11-25). Starting point: the mockup board "How it was dealt" (page "Damage animations"): the 20 slams down with a golden flash, rays and a shine; the 1 drops with a thud, a crack and a sad puff of smoke. The user wants to look at them again first
