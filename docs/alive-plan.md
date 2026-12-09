# Making the app feel "alive" (idea, 2026-12-09, not started)

The user compared the app with https://dividethatbill.com/ ("it just feels alive compared to mine, why?").
This note keeps the analysis and the plan so it can be picked up later.

## What that site does (read with a headless browser on 2026-12-09; only the first screen was seen)

- About 25 animations run with no input: eight emoji stickers drift, the headline gradient slides, the "63 features" tag has a
  moving rainbow background, the feature card floats, starburst badges spin (text counter-rotates), the main button pulses and
  shines, a marquee scrolls further down.
- Staggered entrances (headline, subtitle, button fade up one after another; the card zooms in).
- A personality: playful copy, a rating widget, a chunky arcade-style button.
- Everything slightly off-axis (tilted stickers, tags, badges) and layered with strong shadows.
- Bright, saturated colour and big heavy type.

## Why the app feels still

Nearly all motion is a reaction (hover cards, height glides, level-up stories): between clicks nothing moves. The UI rules
(calm first, "glow means act now") and the dark muted palette add to it. That suits a campaign tool, but reads as static.
The site is a marketing page: copy its mechanisms, not its volume. It must stay inside the UI rules in `CLAUDE.md`
(calm first; rule 13: glow means "act on this now"; rule 18: nothing jumps; 17a: iPhone/Android/Windows/Mac).

## Ideas, in the order to try them

1. **Respond to input with physical feedback** (cheapest, fits a calm tool): ability scores count up/tick when they change,
   the level ring fills with a small overshoot, buttons press down, HP pips pop, chosen cards "stamp" in.
2. **One ambient motion per screen, never more**: slow embers/dust rising behind the hero sidebar in the class colour, a faint
   candle flicker or slow shimmer on the crest / level ring. The Progression tree already has WebGL (`dnd5e/tree/fx.ts`); reuse
   it, don't add a second per-class WebGL layer.
3. **Staggered entrances** when a step or tab changes: cards and class/race options fade up in a short cascade.
4. **A voice in empty and success moments**: plain DM-style lines ("No spells yet. The wizard's book is open."). Not text about
   the page itself (rule 7a).
5. **Make main actions feel like objects**: e.g. a wax-seal "Finish character", a dice tray that bounces (the 3D dice exist).
6. **A little imperfection**: slightly tilted wax seals, class stamps and badges instead of a strict grid.
7. **Retheme the screen by class/race** (ties to the lore work in `docs/lore-plan.md`: the heritage ring and mark on `Crest`,
   class colour): reuse one existing class-colour source (Hero ICONS / `CLASS_PROFILES.color` / `tree/looks.ts`), don't add a fourth.

Proposed first step: a small "life pass" of items 1–3. The user was asked whether to build it directly or first mock it up as a
canvas to pick what feels right (not answered yet).

## Rules for doing it

- Record each animation frame by frame before showing it (web-motion skill; see the "record animations" memory note).
- Respect `prefers-reduced-motion` (no glide, no ambient loops).
- Check Dark and Light, 1370 px and 390 px, no horizontal scroll; phones must not slow down (phone GPU test
  `npm run test:phone` for anything WebGL).
- Ambient loops pause when the tab is hidden and are never on the character sheet's numbers while the player is rolling.
