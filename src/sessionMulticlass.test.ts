// Multiclassing per session (user, 2026-12-03): a character with two or more classes can't join a session that doesn't
// allow it, and level up offers only the character's classes while one of its sessions doesn't.
import { describe, expect, it } from "vitest";
import { joinBlocker, multiclassOffIn } from "./sessions";
import type { StoredCharacter } from "./storage";

const BOOKS = ["PHB14", "XGE", "TCE"];
const rec = (character: Record<string, unknown>): StoredCharacter =>
  ({ id: "c1", system: "dnd2014", books: BOOKS, data: { edition: "2014", species: "human14", background: "soldier14", ...character }, updated: 0 }) as unknown as StoredCharacter;
const fighter = rec({ name: "One class", cls: "fighter", level: 5 });
const fighterRogue = rec({ name: "Two classes", cls: "fighter", level: 5, classOrder: ["fighter", "fighter", "fighter", "fighter", "rogue"], multi: { rogue: {} } });
const session = (allow_multiclass?: boolean) => ({ system: "dnd2014" as const, books: BOOKS, allow_multiclass });

describe("multiclassing in sessions", () => {
  it("blocks a character with two classes from a session that doesn't allow it, and says why", () => {
    expect(joinBlocker(fighterRogue, session(false))?.reason).toBe("Has more than one class, which this session doesn't allow.");
  });
  it("lets it join when multiclassing is allowed, or when the database has no setting yet", () => {
    expect(joinBlocker(fighterRogue, session(true))).toBeNull();
    expect(joinBlocker(fighterRogue, session(undefined))).toBeNull();
  });
  it("lets a one-class character join either way", () => {
    expect(joinBlocker(fighter, session(false))).toBeNull();
  });
  it("level up is limited by the first session that doesn't allow it", () => {
    expect(multiclassOffIn([{ name: "A", allow_multiclass: true }, { name: "B", allow_multiclass: false }])).toBe("B");
    expect(multiclassOffIn([{ name: "A", allow_multiclass: true }, { name: "C" }])).toBeUndefined();
  });
});
