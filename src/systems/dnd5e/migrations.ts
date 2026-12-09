// Saved-character migrations for D&D 5e (2014 and 2024 share the format).
//
// Every save carries `schema`: the format version it was written in. On every read (library cards, the editor,
// session seats, Party, imports) `normalizeCharacter` first runs the steps from the save's version up to
// SCHEMA_VERSION, then fills in missing fields with defaults.
//
// Rules for a step:
// - Only SHAPE changes get a step: a field renamed, removed, split, or read differently. A NEW field needs no step:
//   its default in `normalizeCharacter` is enough.
// - A step is pure (returns a new object) and idempotent (running it on its own output changes nothing): saves
//   are migrated on every read but stored only when edited, and an older open copy of the app on another device can
//   save migrated data back with a lower `schema`, so a step can meet data it already handled.
// - Never rename `name` or `level`: the database reads them from the JSON (`data->>'level'` in
//   supabase/migrations/20261116_party_tools.sql, the audit log). Check `supabase/migrations/` for any other field.
// - Add a test per step in migrations.test.ts, with a save from before the change.
// - Session seats (`session_members.data`) and per-session versions are saved characters too: they go through the
//   same `normalize`, so the same steps.

/** The newest format. Bump it with each new step. */
export const SCHEMA_VERSION = 3;

type Raw = Record<string, unknown>;

interface Step {
  /** The version this step produces. */
  to: number;
  /** What changed in the format. */
  what: string;
  run: (c: Raw) => Raw;
}

/** In order; `to` runs 3, 4, 5… */
export const STEPS: Step[] = [
  {
    to: 3,
    what: "Hit points per level (2026-12-09): `hpMethod` (average / rolled for the whole character) is gone; average means no rolls kept, rolled keeps the rolls in `hpRolls`.",
    run: ({ hpMethod, ...c }) => (hpMethod === "average" ? { ...c, hpRolls: [] } : c),
  },
];

/** The version a save was written in (saves from before the field existed count as 2: it was set from the start). */
export function schemaOf(raw: Raw): number {
  return typeof raw.schema === "number" && raw.schema >= 1 ? Math.floor(raw.schema) : 2;
}

/**
 * Bring a saved character up to SCHEMA_VERSION. A save from a NEWER version (written by a newer copy of the app)
 * is returned untouched: its steps are unknown here, and its fields are kept.
 */
export function migrate(raw: Raw): Raw {
  const from = schemaOf(raw);
  if (from > SCHEMA_VERSION) return raw;
  let c = raw;
  for (const s of STEPS) if (s.to > from) c = s.run(c);
  return { ...c, schema: SCHEMA_VERSION };
}
