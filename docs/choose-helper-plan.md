# "Help me choose": class, subclass and race

User request (2026-12-09): help players decide their class, and extend it to subclass and race. Plan only; nothing built yet.

## What's there today

- **Class step:** 13 cards; hovering one shows its chart (`CLASS_PROFILES` in `data2014/profiles.ts`: six strengths 0–10,
  "how it plays" in one sentence, difficulty Easy / Medium / Advanced), the lore spark and "Meet the X" (`docs/lore-plan.md`).
  The difficulty shows only in the details: tags on the cards were tried and removed as clutter (CHECKLIST "Later").
- **Subclass:** `SubclassPicker` has one plain sentence on what the choice means, a fixed "Beginner-friendly" pick per
  class (`BEGINNER`) and a preview of what each option changes. Only clerics, sorcerers and warlocks pick it at creation;
  the other 10 classes pick it at level 2 or 3 during level-up. 101 subclasses (PHB, Xanathar's, Tasha's).
- **Race:** cards with size, speed, darkvision, ability bonuses; "Good for <Class>" when the race raises the class's main
  ability; the heritage card (quote, lore). 11 races, 21 subraces and lineages.

So the app explains each option well, but a player who doesn't know what they want has to read all 13 (or 9, or 11).
The helper answers the question that comes first: **"which ones suit me?"**

## The idea

One small link above each list: **"Not sure? Help me choose"**. It opens 3–4 questions in plain words, each answered with one
tap (chips, no typing, any can be skipped). As soon as one is answered, the 2–3 best matches get a **"Suits you"** tag with
one line saying why ("you like fighting up close and simple turns"), and a row "Your matches" appears above the list.
Nothing else moves: the list keeps its order (rule 18, nothing jumps) and every option stays pickable. Hovering a match shows
the usual preview. Closing the helper removes the tags; the answers are kept, so reopening it is instant.

It follows the UI rules: optional, one step away, no forced quiz, 2–3 suggestions with a reason (rule 4), plain words, and
"Beginner-friendly" comes from the player's own answer instead of a fixed tag.

### Class: 4 questions

1. **In a fight you'd rather…** hit hard up close · shoot or cast from a distance · protect and heal friends · be sneaky and
   precise · change the battlefield with magic
2. **Outside fights you'd rather…** talk people round · explore and notice things · know things and solve puzzles · be the
   strong one
3. **Magic?** none · a little · a lot
4. **How much to keep track of?** keep it simple · some choices · lots of options

Scored against each class's profile (the six strengths plus a few tags added to `CLASS_PROFILES`: range, healing, stealth,
social, magic amount). Top 3 shown, each with the 1–2 answers that matched best as its reason.

### Subclass: 2–3 questions, picked for that class

The questions come from what actually differs between that class's subclasses, so a Cleric is asked "heal, hit, or
control?" and a Wizard "blast, protect, trick or summon?", never something that doesn't split them. The class answers are
reused (someone who said "keep it simple" gets the simpler subclasses first), so at level-up the helper can show matches
before any new question is answered.

Shown wherever the subclass is picked: the class step for Cleric / Sorcerer / Warlock, the level-up window for the rest.

### Race: 3 questions

1. **What should your character be like?** sturdy · quick and nimble · clever · charming · fierce
2. **Looks:** close to human · small folk · something stranger (dragonborn, tiefling…)
3. **Helps your class most:** answered for them from the class (main ability, plus darkvision or speed where it matters);
   the existing "Good for <Class>" stays as is.

Tasha's custom origin is mentioned in the reason when it would let a race fit the class anyway.

## Data (our own guide, like `CLASS_PROFILES`)

- `data2014/helper.ts`: the questions and answers, and the scoring (pure functions, no UI).
- Class tags: added to `CLASS_PROFILES`.
- **`SUBCLASS_PROFILES`** (new, 101 entries): role tags (damage, healing, control, defense, stealth, social, summons,
  mobility, ranged), complexity (simple / some / lots) and "how it plays" in one sentence. Written from the subclass's own
  features in the app's data and the book pages, so the tags match what the subclass really gives. Replaces the fixed
  `BEGINNER` map.
- **`RACE_PROFILES`** (new, 11 races + subraces): traits tags (sturdy, quick, clever, charming, fierce, darkvision, small,
  stranger) from the race data and book.
- These are judgements, not rules, written in our own words (no book text), like the class chart today
  ("A rough guide…, not a rule").
- **Answers saved on the character** (`helper`: the answer ids; a new field, so only a default in `normalizeCharacter`,
  no migration step) so the level-up subclass helper can reuse them, and the creation draft keeps them.

## Tests

- Every class, subclass and race has a profile (a new one without a profile fails the test).
- Every answer combination gives 2–3 matches with a reason; the results are always the same for the same answers.
- No dead options: every class, every subclass within its class and every race is a top-3 match for some answers.
- A few hand-checked cases ("hit up close, be the strong one, no magic, simple" → Barbarian / Fighter first).
- Browser check `scripts/qa-helper.mjs`: open the helper on each step, answer, tags appear, nothing moves, PC and phone,
  Dark and Light.

## Steps

1. **Mockup first** (as with the lore and the class icons): the three helpers on PC and phone, open and closed, on a canvas
   for you to approve the look and the wording of the questions.
   User, 2026-12-09: give it a face: a wise middle-aged innkeeper in a tavern asks the questions. Mockup canvas
   "Help me choose — the innkeeper": https://claude.ai/artifact/VJEkuqKus69E84R1ELo4GE (Aldric, The Wayward Lantern;
   full scene for class, a short strip for race and subclass). Picture: the user wanted a burly, bearded, painted barkeep like
   their reference image; made with Canva's image generator from that reference, kept in `reference/innkeeper/`
   (git-ignored; full size + 900 px). One picture, no moods yet.
   Matching lesson from the mockup: "range + lots of magic + puzzles + lots of options" left Sorcerer out because the magic
   answer weighed too little. Weigh magic strongly, and make that a hand-checked test case.
2. **Done 2026-12-09:** class helper: data, scoring, UI on the class step, tests. User chose motion options 1 (blink) and
   2 (depth) with every scene effect, without the talking mouth. Defaults taken for the open questions: name Aldric; the talk
   waits behind "Not sure? Ask Aldric" (doesn't open by itself); full scene for class; the picture is the same in Dark and
   Light. Tag wording "Suits you". Answers live while the step is open (not saved on the character yet: that comes with
   the subclass helper). Scoring change from the tests: a class with the opposite magic amount now loses 6 (was 3), so
   "lots of magic" never suggests a Fighter.
3. **Done 2026-12-09:** subclass profiles (101) and the subclass helper, in creation and level-up; `BEGINNER` retired.
   - `data2014/subclassHelper.ts`: per class two questions that split its subclasses, and a profile per subclass (`tags`
     matched by the answers, `level` = how much to keep track of, `beginner` = the same 13 Beginner-friendly picks as before).
     Tags read from each subclass's features in `data2014/subclasses.ts`. Changed from the plan: no new "how it plays"
     sentence per subclass (the existing `summary` is shown), so no game text was written from memory.
   - Only subclasses that match something said are marked (up to 3; 2 when a class has 4 or fewer), so a clear answer
     ("dragon blood") can give a single pick. Tests `subclassHelper.test.ts` (every subclass reachable, no dead answers).
   - Answers are saved on the character (`Character.helper`: class answers + `sub.<class>.<question>`), so the strip opens
     by itself at level-up with picks already marked from "keep it simple / lots of options".
   - UI: the shared strip `components/AldricStrip.tsx` (also `AskAldric`), styles `.aldric-*` in `styles/creation.css`.
     Not in the Progression tree's subclass pick (that panel stays as it is).
4. **Done 2026-12-09:** race profiles and the race helper (the same strip, on the race step, 2014 races only).
   - `data2014/raceHelper.ts`: two questions ("What's your character like?", "And to look at?"); the third ("helps your
     class") is answered for them: +1 for a race that raises the class's main ability (the "Good for <Class>" test), named
     in the reason. Profiles are a reading of each race's traits and bonuses in `races.ts`, not book text.
   - Changed from the plan: "A bit of everything" added to the first question (humans, half-elves, custom lineage), and
     "Elves, dwarves, the old folk" to the looks (they fit none of the three planned answers). Darkvision and speed are not
     scored. A subrace is named when exactly one fits the first answer ("I'd pick Wood Elf"); Choose sets it too.
   - With Tasha's allowed, a pick that doesn't raise the class's ability says its bonuses can move ("Customize your origin").
   - Tests `raceHelper.test.ts`; browser check in `qa-helper.mjs` (creation, after the Cleric).
5. Browser round PC + phone, Dark + Light; CHECKLIST and CLAUDE.md notes.

## Questions for you

- Should the helper open by itself the first time someone makes a character (no characters yet), or always stay behind
  the "Help me choose" link?
- ~~Race: are looks a fair question?~~ User, 2026-12-09: yes, looks is a fair question.
- Wording: is "Suits you" right for the tag, or something else ("Your match", "Good fit")?
