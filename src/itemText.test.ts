// Book text for the Wiki's items the SRD leaves out (docs/wiki-complete.md task 4): every one has it, with its page, and
// none of the scan's tell-tale slips survive (they're fixed in scripts/itemtext-fixes.json, checked on the pages).
import { describe, expect, it } from "vitest";
import fs from "fs";
import { BOOK_ITEMS } from "./bookItems";

type Part = string | { table: string[][] } | { block: string[] } | { head: string };
const texts = JSON.parse(fs.readFileSync("public/item-text-2014.json", "utf8")) as Record<string, { book: string; page: number; text: Part[] }>;
const strings = (p: Part[]) => p.flatMap((x) => (typeof x === "string" ? [x] : "table" in x ? x.table.flat() : "block" in x ? x.block : [x.head]));

describe("item book text", () => {
  it("every Xanathar's, Tasha's and DMG item outside the SRD has its text and page", () => {
    const missing = BOOK_ITEMS.filter((i) => !texts[i.id]?.text.length).map((i) => i.name);
    expect(missing).toEqual([]);
    for (const i of BOOK_ITEMS) expect(texts[i.id].page, i.name).toBeGreaterThan(0);
  });

  it("no scan slips: dice with letters, split digits, stray marks, merged artifact lists", () => {
    for (const [id, t] of Object.entries(texts))
      for (const s of strings(t.text)) {
        expect(s, id).not.toMatch(/\b[lI]d\d|\bd[lIO]\d|\d [d]\d|[~^]|\.\.|,\.|\b(\d) (\d) feet/);
        expect(s, id).not.toMatch(/propert(y|ies) \d (minor|major)/);
      }
  });

  it("tables that are tables (Teeth of Dahlver-Nar, Luba's Tarokka of Souls, Instrument of the Bards)", () => {
    const table = (id: string) => texts[id].text.find((p): p is { table: string[][] } => typeof p !== "string" && "table" in p)?.table;
    expect(table("tce-teeth-of-dahlver-nar")).toHaveLength(21);
    expect(table("tce-luba-s-tarokka-of-souls")?.[7]).toEqual(["7", "Ghost", "Ghost"]);
    expect(table("dmg-instrument-of-the-bards-cli-lyre")?.[4]?.[0]).toBe("Cli lyre");
  });
});
