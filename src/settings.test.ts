import { beforeEach, describe, expect, it, vi } from "vitest";
import { backgroundOf, motionOf, skinFor, themeChoiceOf } from "./look";
import { changePlaySettings, PLAY_DEFAULTS, playSettings, playSettingsOf, startPlaySettings } from "./playSettings";
import { backupOf, parseImportFile, type StoredCharacter } from "./storage";
import { getSystem } from "./systems/registry";
import { unlocksBetween } from "./components/LevelChange";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
});
beforeEach(async () => {
  store.clear();
  await startPlaySettings("reset", {}, async () => {});
});

describe("look", () => {
  it("reads old and unknown saves", () => {
    expect(themeChoiceOf(null)).toBe("dark");
    expect(themeChoiceOf("hero")).toBe("dark");
    expect(themeChoiceOf("parchment")).toBe("light");
    expect(themeChoiceOf("auto")).toBe("auto");
    expect(backgroundOf(null)).toBe("charred");
    expect(backgroundOf("plain")).toBe("plain");
    expect(motionOf("nonsense")).toBe("full");
    expect(skinFor("light")).toBe("light");
  });
});

describe("play settings", () => {
  it("fills in anything missing or broken", () => {
    expect(playSettingsOf(null)).toEqual(PLAY_DEFAULTS);
    expect(playSettingsOf({ dice: "x", hp: "roll", skipBooks: ["XGE", 3], awake: false })).toEqual({ dice: "3d", hp: "roll", skipBooks: ["XGE"], awake: false });
  });
  it("takes the account's settings on a new device", async () => {
    await startPlaySettings("a", { dice: "numbers" }, async () => {});
    expect(playSettings().dice).toBe("numbers");
  });
  it("a newer choice on the account wins over this device's sent copy", async () => {
    await changePlaySettings("a", { hp: "roll" }, async () => {});
    await startPlaySettings("a", { hp: "average", dice: "numbers" }, async () => {});
    expect(playSettings()).toMatchObject({ hp: "average", dice: "numbers" });
  });
  it("keeps a change that couldn't be sent, and sends it at the next start", async () => {
    await changePlaySettings("a", { dice: "numbers" }, async () => {
      throw new Error("offline");
    });
    const sent = vi.fn(async () => {});
    await startPlaySettings("a", { dice: "3d" }, sent);
    expect(playSettings().dice).toBe("numbers");
    expect(sent).toHaveBeenCalledWith(expect.objectContaining({ dice: "numbers" }));
  });
  it("doesn't leak from one account to the next", async () => {
    await changePlaySettings("a", { dice: "numbers" }, async () => {});
    await startPlaySettings("b", undefined, async () => {});
    expect(playSettings()).toEqual(PLAY_DEFAULTS);
  });
});

const sys = getSystem("dnd2014")!;
const hero = (name: string, level = 3): StoredCharacter => ({ id: name, system: "dnd2014", books: ["PHB14", "XGE"], created: 1, updated: 1, data: sys.normalize({ edition: "2014", name, level, cls: "fighter" }), pending: ["3:hp"] });

describe("save a copy", () => {
  it("brings every character back", () => {
    const ana = hero("Ana");
    const { list, failed, backup } = parseImportFile(JSON.stringify(backupOf([ana, hero("Bo")])));
    expect(backup).toBe(true);
    expect(failed).toBe(0);
    expect(list.map((r) => (r.data as { name: string }).name)).toEqual(["Ana", "Bo"]);
    expect(list[0]).toMatchObject({ books: ["PHB14", "XGE"], pending: ["3:hp"], data: ana.data });
    expect(new Set(list.map((r) => r.id)).size).toBe(2);
  });
  it("skips one it can't read, and still reads single files", () => {
    const file = backupOf([hero("Ana")]) as { characters: unknown[] };
    file.characters.push({ nope: 1 });
    expect(parseImportFile(JSON.stringify(file))).toMatchObject({ failed: 1, list: [{ system: "dnd2014" }] });
    expect(parseImportFile(JSON.stringify(backupOf([hero("Ana")]).characters[0]))).toMatchObject({ backup: false, failed: 0 });
    expect(() => parseImportFile("{nope")).toThrow(/valid JSON/);
  });
});

describe("hit points on a level-up", () => {
  const hp = () => unlocksBetween(sys, hero("Ana").data as never, ["PHB14"], 2, 3).find((u) => u.id === "3:hp")!;
  it("is a note by default and a step when the setting is to roll", async () => {
    expect(hp()).toMatchObject({ optional: true });
    expect(hp().onDone).toBeUndefined();
    await changePlaySettings("a", { hp: "roll" }, async () => {});
    expect(hp()).toMatchObject({ optional: false });
    expect(hp().detail).toMatch(/^Roll a d10 .*average \(6\)/);
    expect(hp().onDone!({})).toEqual({});
  });
});
