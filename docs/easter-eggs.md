# Easter eggs in Settings

**In the app since 2026-12-25** (part 3's table; not the gifts). The mockups stay in `reference/easter-eggs/` (git-ignored: a private photo).

- `src/eggs/find.ts`: where they hide (`useEggs` in `components/Settings.tsx`). Comes with Settings; the rest loads when somebody gets warm.
- `src/eggs/show.ts` + `eggs.css`: what he does, plain DOM in one layer; `stop()` puts everything back. `chase.ts`: the corridors. `kanye.webp`.
- `src/eggs/song.ts`, `sound.ts`, `components/SongRow.tsx` (Settings, Account, admin only): one song for everyone in the private bucket
  `egg-song` (**run `supabase/migrations/20261225_egg_song.sql`**; without it there's just no song). The start second is in the file's name.
- A device that asks for less motion: he never comes. The 30 seconds only count with Motion on Full.
- Check: `node scripts/qa-eggs.mjs [phone] [light] http://localhost:5199` (dev server; one run at a time, the test account allows one login).
  Not tested: a real phone, iPhone sound, the real bucket and song.

# The mockup

**See it:** `python -m http.server 5210 --bind 127.0.0.1 --directory reference/easter-eggs/game`, then http://localhost:5210.
Pick a song file (it stays on the PC) and press Play. Without one it tries the official YouTube upload.

## What there is
1. **The chase** (`game/chase.js`): Kanye chases you through yellow Backrooms corridors while "All of the Lights" plays
   (the Garry's Mod nextbot meme). Find the green door.
   - The Settings page breaks up like a bad video for 0.5 s, then the picture is clear (only a few blocks smear on fast turns).
   - You run 7 steps/s, he runs 8 at once, no build-up. In a turn he drops to 20% speed and turns 1.6 rad/s: corners,
     sudden turns and a late sidestep lose him. Numbers: `ME, HIM, SLOW, TURN` in `chase.js`.
   - W A S D / arrows, Space jumps (for fun, not over him), Play takes the mouse, Esc stops. Phone: hold to run, slide to
     turn, flick up to jump.
   - 60 simulated games each: standing still caught in ~2 s; late sidestep always works; knowing the way 57 of 60 out in
     ~12 s; lost players last 6-16 s and never found the door.
2. **The gift**: 6 Tavern bellies (cartoon) or 7 The secret picture (the real photo, untouched, as a door).

3. **What he does depends on where you find him** (user, 2026-12-25; `game/pops.html`, `pops.js`; http://localhost:5210/pops.html).
   All are on at once in the mockup's Settings page:

   | Found by | He |
   |---|---|
   | Saving the name Ye / Kanye (the name isn't changed) | PC: the chase, then (out or caught) everything is him. Phone: everything is him |
   | Pressing + past 120% on App size | Jumpscare with the song the first time, then in turns with the thief (one button, always given back) |
   | Doing nothing for 30 s, page visible, once per visit | Stares until you move, then peekaboo; ignored 3 times he leaves |
   | Switching Motion 6 times | Moves the furniture; the card stays crooked until tapped |
   | Tapping the title 5 times | Every tap throws one |

   - **The green door is the way out of an easter egg**, also in the chase. Those that end by themselves have none. Esc ends any.
   - Dropped: the tiny one, every tap he stays, tap him get two (kept in `old/`). No words put in his mouth: he's a real person.
   - Before the first tap a browser may block the song; the first tap then starts it.

## Wishes to keep (user)
Simple, unfinished, funny, unpredictable, few effects. The real song, no made-up horns; the user adds their own copy.
**One song for everyone, and only the admin account can change it** (user, 2026-12-25): private Supabase bucket, logged-in
users read, admin writes (`is_admin`), the picker only shows for the admin.

## Open questions
- Where do the gifts go? Which gift, 6 or 7? (7 goes public: the friend should agree.)
- An arrow or hint towards the door? A jump that clears him?

## Tests of the mockup (`tests/`, needs puppeteer-core from this project)
`pops.mjs <picture folder>` tries every way in and every pop-up; `sim.mjs` balances speeds without a screen; `chase.mjs`, `jump.mjs`, `sharp.mjs`, `start.mjs` drive the page. Always through
`nolock.mjs`: real pointer lock grabs the user's own cursor, even from headless Chrome.
