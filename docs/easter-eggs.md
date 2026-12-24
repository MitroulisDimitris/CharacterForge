# Easter eggs for Settings (mockup stage)

Nothing of this is in the app yet. Everything is in `reference/easter-eggs/` (git-ignored: it holds a private photo).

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

## Wishes to keep (user)
Simple, unfinished, funny, unpredictable, few effects. The real song, no made-up horns; the user adds their own copy.

## Open questions
- Escape him = you get the gift? Which gift, 6 or 7? (7 goes public: the friend should agree.)
- An arrow or hint towards the door? A jump that clears him?

## When building it in
Load it only when found; one file per egg; if YouTube is used, allow it in `scripts/headers.mjs`; don't put the song file on
the public site; respect Motion Calm / Off. Not tested yet: a real phone, the real song, iPhone sound.

## Tests (`tests/`, needs puppeteer-core from this project)
`sim.mjs` balances speeds without a screen; `chase.mjs`, `jump.mjs`, `sharp.mjs`, `start.mjs` drive the page. Always through
`nolock.mjs`: real pointer lock grabs the user's own cursor, even from headless Chrome.
