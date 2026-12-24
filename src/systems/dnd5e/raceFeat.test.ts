// The race's feat (Variant Human, Custom Lineage) is chosen by the player, not preselected (user, 2026-12-25).
import { describe, expect, it } from "vitest";
import { freshCharacter2014, normalizeCharacter, type Character } from "./character";
import { deriveCharacter } from "./derive";

const make = (patch: Partial<Character>): Character => ({ ...freshCharacter2014(), cls: "fighter", ...patch });
const asks = (c: Character) => deriveCharacter(c).warnings.some((w) => / feat\.$/.test(w.text) && w.section === "species-choices");

describe("the race's feat", () => {
  for (const species of ["humanVariant14", "customLineage"])
    it(`${species}: none at first, with a to-do`, () => {
      const c = make({ species });
      expect(deriveCharacter(c).feats).toEqual([]);
      expect(asks(c)).toBe(true);
      expect(asks(normalizeCharacter(JSON.parse(JSON.stringify(c)), "2014"))).toBe(true);
      const done = make({ species, humanFeat: "lucky" });
      expect(deriveCharacter(done).feats.map((f) => f.id)).toEqual(["lucky"]);
      expect(asks(done)).toBe(false);
    });
  it("isn't asked of a race without one", () => expect(asks(make({ species: "halfOrc14" }))).toBe(false));
  it("a saved character keeps its feat", () => {
    expect(deriveCharacter(normalizeCharacter({ ...make({ species: "humanVariant14" }), humanFeat: "alert" }, "2014")).feats[0].id).toBe("alert");
  });
});
