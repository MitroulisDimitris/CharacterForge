// Import/export and old-save migration.
import { beforeAll, describe, expect, it } from "vitest";
import { LEGACY_V1_BOOKS, parseImport } from "./storage";
import { getSystem, loadSystems } from "./systems/registry";

// 3.5 and Pathfinder load on demand in the app.
beforeAll(() => loadSystems(["dnd35", "pf2e"]));
import { defaultCharacter } from "./systems/dnd5e/character";
import { parryPF2 } from "./systems/pf2e/character";

describe("import", () => {
  it("reads a version-1 save (from before rules selection) as D&D 2024 with identical numbers", () => {
    const v1 = { ...defaultCharacter() } as Record<string, unknown>;
    delete v1.edition;
    const rec = parseImport(JSON.stringify(v1));
    expect(rec.system).toBe("dnd2024");
    expect(rec.books).toEqual(LEGACY_V1_BOOKS);
    const sys = getSystem("dnd2024")!;
    const d = sys.derive(sys.normalize(rec.data), rec.books) as { hpMax: number; ac: number; spellDc: number };
    expect([d.hpMax, d.ac, d.spellDc]).toEqual([32, 17, 16]);
  });

  it("round-trips a version-2 export and keeps core books", () => {
    const file = { format: "character-forge", version: 2, system: "pf2e", books: ["PC2"], character: parryPF2() };
    const rec = parseImport(JSON.stringify(file));
    expect(rec.system).toBe("pf2e");
    expect(rec.books.sort()).toEqual(["PC", "PC2"]);
    expect((rec.data as { name: string }).name).toBe("Parry Hotter");
  });

  it("rejects unknown systems and junk", () => {
    expect(() => parseImport(JSON.stringify({ format: "character-forge", version: 2, system: "gurps", books: [], character: {} }))).toThrow(/doesn't know/);
    expect(() => parseImport("{nope")).toThrow(/valid JSON/);
    expect(() => parseImport(JSON.stringify({ hello: 1 }))).toThrow(/doesn't look like/);
  });
});

describe("rule sets that aren't open yet", () => {
  it("an import names the rule set as coming soon when its code isn't loaded", async () => {
    const reg = await import("./systems/registry");
    const i = reg.SYSTEMS.findIndex((s) => s.id === "pf2e");
    const [pf] = reg.SYSTEMS.splice(i, 1);
    try {
      const file = JSON.stringify({ format: "character-forge", version: 2, system: "pf2e", books: ["PC"], character: parryPF2() });
      expect(() => parseImport(file)).toThrow(/Pathfinder 2e \(Remaster\), which is coming soon/);
    } finally {
      reg.SYSTEMS.push(pf);
    }
  });
  it("the name list matches the rule sets' own names", async () => {
    const reg = await import("./systems/registry");
    for (const s of reg.SYSTEMS) expect(reg.systemInfo(s.id)).toMatchObject({ name: s.name, short: s.short, tagline: s.tagline });
    expect(reg.SYSTEMS.map((s) => s.id).sort()).toEqual(reg.SYSTEM_LIST.map((s) => s.id).sort());
  });
});
