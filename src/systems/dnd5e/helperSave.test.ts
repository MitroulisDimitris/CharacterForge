import { describe, expect, it } from "vitest";
import { normalizeCharacter } from "./character";

describe("Aldric's answers on the character", () => {
  it("defaults to none and keeps only text answers", () => {
    expect(normalizeCharacter({ cls: "fighter" }, "2014").helper).toEqual({});
    expect(normalizeCharacter({ cls: "fighter", helper: { track: "simple", "sub.fighter.want": "plain", bad: 3 } }, "2014").helper).toEqual({ track: "simple", "sub.fighter.want": "plain" });
    expect(normalizeCharacter({ cls: "fighter", helper: "nonsense" }, "2014").helper).toEqual({});
  });
});
