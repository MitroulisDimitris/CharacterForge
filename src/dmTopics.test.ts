import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resultOf, diceFor } from "./dice/roll";
import { DM_GROUPS, DM_TOPICS, dmTopicOf } from "./dmTopics";
import { rowFor, rowText, rulePieces, tableDie } from "./rollTable";
import { CHIPS, RULE_BOOK, localEntries } from "./wiki";

const texts = JSON.parse(readFileSync("public/wiki-text-2014.json", "utf-8")) as Record<string, { text: unknown[] }>;
const tables = RULE_BOOK.flatMap((p) => texts[`rule:bk-${p.id}`].text.flatMap((x) => (x && typeof x === "object" && "table" in x ? [{ id: p.id, table: (x as { table: string[][] }).table }] : [])));

describe("the Wiki's DM section", () => {
  it("every page a topic names exists, and is named once", () => {
    const named = DM_TOPICS.flatMap((t) => t.pages ?? []);
    expect(new Set(named).size).toBe(named.length);
    for (const id of named) expect(RULE_BOOK.some((p) => p.id === id), id).toBe(true);
    const chapters = DM_TOPICS.flatMap((t) => t.chapters ?? []);
    expect(new Set(chapters).size).toBe(chapters.length);
    for (const c of chapters) expect(RULE_BOOK.some((p) => p.chapter === c), c).toBe(true);
    expect(new Set(DM_TOPICS.map((t) => t.id)).size).toBe(DM_GROUPS.flatMap((g) => g.topics).length);
  });

  it("no topic is empty; the DMG is all here, the Player's Handbook never", () => {
    const dm = localEntries().filter((e) => e.sec === "dm");
    for (const t of DM_TOPICS) expect(dm.filter((e) => e.tags.includes(t.id)).length, t.name).toBeGreaterThan(1);
    expect(dm.length).toBeGreaterThanOrEqual(350);
    for (const p of RULE_BOOK) {
      if (p.book === "DMG" || p.book === "MM") expect(dmTopicOf(p), p.id).toBeTruthy();
      if (p.book === "PHB14" || p.under) expect(dmTopicOf(p), p.id).toBeUndefined();
    }
    expect(CHIPS.rules!.length).toBeLessThanOrEqual(16);
  });
});

describe("tables you roll on", () => {
  it("every table headed by plain dice covers each total once", () => {
    const dice = tables.filter((t) => /^d\d+( \+ d\d+)?$/.test(t.table[0][0]));
    expect(dice.length).toBeGreaterThan(300);
    for (const t of dice) expect(tableDie(t.table), `${t.id}: ${t.table[0].join(", ")}`).toBeTruthy();
  });
  it("finds the row, 00 is 100; a roll that adds your level isn't rolled", () => {
    const d = tableDie([["d100", "X"], ["01–06", "a"], ["07–99", "b"], ["00", "c"]])!;
    expect([1, 6, 7, 99, 100].map((n) => rowFor(d, n))).toEqual([0, 0, 1, 1, 2]);
    expect(tableDie([["d100 + Level", "X"], ["01–50", "a"], ["51–00", "b"]])).toBeNull();
    expect(tableDie([["d6", "X"], ["1–2", "a"], ["4–6", "b"]])).toBeNull();
    expect(tableDie([["Item", "Price"], ["1", "2"]])).toBeNull();
  });
  it("says the row in one line", () => {
    expect(rowText(["d100", "Encounter"], ["01", "1 giant owl"])).toBe("1 giant owl");
    expect(rowText(["d100", "CP", "SP"], ["01", "5d6 (17)", "—"])).toBe("CP: 5d6 (17)");
    expect(rowText(["d100", "CP", "SP"], ["01", "—", "—"])).toBe("Nothing");
  });
  it("dice in a sentence, multiplied when the book says so", () => {
    expect(rulePieces("4d6 × 1,000 gp and 1d6 + 3 hyenas").map((p) => p.text)).toEqual(["4d6 × 1,000", " gp and ", "1d6 + 3", " hyenas"]);
    const spec = { label: "", kind: "free" as const, tone: "player" as const, ...rulePieces("2d6 × 100")[0].dice! };
    expect(resultOf(spec, diceFor(spec), [3, 4]).total).toBe(700);
    expect(rulePieces("a d20, or 1d3 apes")).toEqual([{ text: "a d20, or 1d3 apes" }]);
    for (const t of tables) for (const row of t.table) for (const c of row) expect(rulePieces(c).map((p) => p.text).join("")).toBe(c);
  });
});
