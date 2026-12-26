// The (i) on "Remove …" to-dos: every over-the-limit check says how the limit is reached (derive/overLimit.ts).
import { describe, expect, it } from "vitest";
import { getSystem } from "../registry";
import { buildTodos } from "../../todo";
import type { Warning } from "../types";

const system = getSystem("dnd2014")!;
const BOOKS = ["PHB14", "XGE", "TCE"];
const base = { STR: 15, DEX: 10, CON: 13, INT: 8, WIS: 12, CHA: 14 };
const names = (n: number) => Array.from({ length: n }, (_, i) => `Item ${i}`);
const sheet = (data: Record<string, unknown>) =>
  system.derive(system.normalize({ edition: "2014", species: "human14", background: "soldier14", base, ...data } as never), BOOKS) as unknown as { warnings: Warning[]; attunedMax: number };
const why = (data: Record<string, unknown>, start: string) => sheet(data).warnings.find((w) => w.text.startsWith(start))?.info;
const things = (n: number) => names(n).map((name, i) => ({ id: `i${i}`, name, qty: 1, weight: 1, attuned: true }));

describe("why something has to be removed", () => {
  const paladin = { cls: "paladin", level: 5, subclass: "vengeance", fightingStyle: "defense", asiOpen: ["paladin:4"], prepared: ["Bless", "Command", "Cure Wounds", "Heroism", "Aid", "Find Steed"] };
  it("prepared spells: the ability modifier and half the level, and that the ability changes it", () => {
    const b = why(paladin, "Prepared spells")!;
    const limit = Number(b.total);
    expect(b.lead).toBe(`You have 6 and the limit is ${limit}, so ${6 - limit} have to go.`);
    expect(b.lines.map((l) => l.label)).toEqual(["Charisma modifier", "Half your Paladin level"]);
    expect(b.lines.reduce((s, l) => s + l.value, 0)).toBe(limit);
    expect(b.notes.join()).toMatch(/follows your Charisma/);
  });
  it("says nothing while within the limit", () => {
    expect(why({ ...paladin, prepared: ["Bless"] }, "Prepared spells")).toBeUndefined();
  });
  it.each<[string, Record<string, unknown>, string]>([
    ["cantrips", { cls: "sorcerer", level: 1, cantrips: names(6) }, "Cantrips"],
    ["spells known", { cls: "sorcerer", level: 1, prepared: names(6) }, "Spells known"],
    ["spellbook", { cls: "wizard", level: 1, spellbook: names(9) }, "Spellbook"],
    ["Metamagic", { cls: "sorcerer", level: 3, metamagic: ["quickened", "twinned", "subtle"] }, "Metamagic"],
    ["invocations", { cls: "warlock", level: 2, invocations: ["agonizingBlast", "devilsSight", "beguilingInfluence"] }, "Eldritch Invocations"],
    ["infusions", { cls: "artificer", level: 2, infusions: names(6) }, "Infusions"],
    ["Magical Secrets", { cls: "bard", level: 10, secrets: names(6) }, "Magical Secrets:"],
    ["Magical Secrets at 18th", { cls: "bard", level: 18, secrets: names(9) }, "Magical Secrets:"],
    ["the Hunter's techniques", { cls: "ranger", level: 11, subclass: "hunter", subclassPicks: ["steelWill", "volley", "whirlwind"] }, "Multiattack: 2 of 1"],
    ["attuned items, artificer 14", { cls: "artificer", level: 14, inventory: things(6) }, "Attuned to 6"],
    ["languages", { languages: names(9), cls: "fighter", level: 1 }, "9 languages"],
    ["attuned items", { cls: "fighter", level: 5, inventory: things(4) }, "Attuned to 4"],
    ["weight", { cls: "fighter", level: 1, inventory: [{ id: "a", name: "Anvil", qty: 1, weight: 900 }] }, "Carrying"],
  ])("%s", (_, data, start) => {
    const b = why(data, start);
    expect(b?.lead).toMatch(/^You /);
    expect(b!.lines.length).toBeGreaterThan(0);
  });
  it("reaches the To do list", () => {
    const t = buildTodos(sheet(paladin).warnings, []).todos.find((x) => /^Remove .* spells? /.test(x.text));
    expect(t?.info?.title).toBe("Spells you can prepare");
  });
});

describe("attuned items", () => {
  it("3 for everyone, 4 from artificer level 10 (Magic Item Adept)", () => {
    expect(sheet({ cls: "artificer", level: 9 }).attunedMax).toBe(3);
    expect(sheet({ cls: "fighter", level: 10 }).attunedMax).toBe(3);
    expect(sheet({ cls: "artificer", level: 10 }).attunedMax).toBe(4);
    expect(why({ cls: "artificer", level: 10, inventory: things(4) }, "Attuned to")).toBeUndefined();
  });
});
