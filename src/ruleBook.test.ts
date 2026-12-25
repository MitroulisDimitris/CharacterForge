import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { RULE_BOOK, RULE_PAGES, bookRuleEntries, chapterTag, localEntries, ruleChapters, type RuleBookPage } from "./wiki";

const sample: RuleBookPage[] = [
  { id: "checks", name: "Ability checks", chapter: "Using Ability Scores", book: "PHB14", page: 174, words: "dc" },
  { id: "saves", name: "Saving throws", chapter: "Using Ability Scores", book: "PHB14", page: 179 },
  { id: "cover", name: "Cover", chapter: "Combat", book: "PHB14", page: 196 },
];

describe("rules pages with the book's text (task 7)", () => {
  it("turns pages into Wiki entries with a chapter tag, book and search words", () => {
    const e = bookRuleEntries(sample);
    expect(e.map((x) => x.id)).toEqual(["bk-checks", "bk-saves", "bk-cover"]);
    expect(e[0]).toMatchObject({ sec: "rules", tags: [chapterTag("Using Ability Scores")], book: "PHB" });
    expect(e[0].words).toContain("dc");
    expect(ruleChapters(sample)).toEqual(["Using Ability Scores"]); // Combat shares the Combat chip the Rules section already has
  });

  it("a page folded under a short page has no row of its own; a Combat page also carries the Combat chip", () => {
    const e = bookRuleEntries([{ id: "a", name: "A", chapter: "Combat", book: "PHB14", page: 1 }, { id: "b", name: "B", chapter: "Combat", book: "PHB14", page: 2, under: "cover" }]);
    expect(e.map((x) => x.id)).toEqual(["bk-a"]);
    expect(e[0].tags).toContain("combat");
    expect(ruleChapters([{ id: "a", name: "A", chapter: "Combat", book: "PHB14", page: 1 }])).toEqual([]);
  });

  it("the pages with book text never get fewer (task 7 shipped 129, task 8.3 + 8.1 187, 8.2 236, 8.6 283, 8.7 333, 8.4 357, 8.5 444, task-9 follow-up 485)", () => {
    expect(RULE_BOOK.length).toBeGreaterThanOrEqual(485);
  });

  it("the shipped list is well formed: unique ids, in the Wiki, each with its text", () => {
    const texts = JSON.parse(readFileSync("public/wiki-text-2014.json", "utf-8")) as Record<string, { page: number; text: unknown[] }>;
    const ids = RULE_BOOK.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    const wiki = new Set(localEntries().filter((e) => e.sec === "rules" || e.sec === "dm").map((e) => e.id));
    for (const p of RULE_BOOK) {
      if (p.under) expect(RULE_PAGES.some((r) => r.id === p.under), `${p.id} is under a page that doesn't exist`).toBe(true);
      else expect(wiki.has(`bk-${p.id}`), p.id).toBe(true);
      expect(texts[`rule:bk-${p.id}`]?.text.length, `${p.id} has no text`).toBeGreaterThan(0);
      expect(texts[`rule:bk-${p.id}`].page, p.id).toBe(p.page);
    }
  });
});
