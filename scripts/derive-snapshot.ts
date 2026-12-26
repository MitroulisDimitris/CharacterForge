// Records everything deriveCharacter returns for ~1,600 characters (every 2014 class and subclass at levels 1-10, with
// races, backgrounds, feats, gear, magic items and choices rotated through, plus the 2024 Sorcerer), so a refactor of
// the engine can be checked to change nothing:
//   npx vite-node scripts/derive-snapshot.ts            → scripts/out/derive-snapshot.json
//   npx vite-node scripts/derive-snapshot.ts compare    → compares with that file, lists what differs
import fs from "fs";
import { createHash } from "crypto";
import { emptyBonusFeat, freshCharacter2014, defaultCharacter, newId, type Character } from "../src/systems/dnd5e/character";
import { deriveCharacter } from "../src/systems/dnd5e/derive";
import { RULES } from "../src/systems/dnd5e/rules";
import { FAVORED_ENEMIES, stylesFor } from "../src/systems/dnd5e/data2014/classes";
import { INFUSIONS, INVOCATIONS, PACT_BOONS } from "../src/systems/dnd5e/data2014/warlock";
import { asiLevels } from "../src/systems/dnd5e/data2014/tables";
import { SKILLS, type Ability } from "../src/systems/dnd5e/data/core";

const OUT = "scripts/out/derive-snapshot.json";
const R = RULES["2014"];
const ALL = ["PHB14", "XGE", "TCE"];
const ABIL: Ability[] = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];
const item = (name: string, o: Record<string, unknown> = {}) => ({ id: `i-${name}`, name, qty: 1, weight: 1, equipped: true, ...o });
// gear sets rotated through: none, light, medium, heavy + shield, unarmored with magic items, a ranged kit
const KITS = [
  [],
  [item("Leather Armor"), item("Rapier"), item("Dagger", { qty: 2 }), item("Shortbow"), item("Thieves' Tools")],
  [item("Scale Mail"), item("Shield"), item("Mace"), item("Javelin", { qty: 4 }), item("Holy Symbol")],
  [item("Chain Mail"), item("Shield, +1"), item("Longsword +1"), item("Handaxe", { qty: 2 }), item("Ring of Protection", { attuned: true })],
  [item("Quarterstaff"), item("Bracers of Defense", { attuned: true }), item("Cloak of Protection", { attuned: true }), item("Gauntlets of Ogre Power", { attuned: true }), item("Rod of the Pact Keeper +1", { attuned: true }), item("Diamond")],
  [item("Studded Leather"), item("Longbow"), item("Shortsword", { equipped: false }), item("Greatsword"), item("Plate", { weight: 65 }), item("Amulet of Health", { attuned: true })],
];
const SPECIES: [string, string][] = [
  ["human14", ""], ["dwarf14", "hill"], ["dwarf14", "mountain"], ["elf14", "high"], ["elf14", "wood"], ["elf14", "drow"],
  ["halfling14", "lightfoot"], ["halfling14", "stout"], ["humanVariant14", ""], ["dragonborn14", "red"], ["gnome14", "forest"],
  ["gnome14", "rock"], ["halfElf", ""], ["halfOrc14", ""], ["tiefling14", ""], ["customLineage", "skill"], ["customLineage", "darkvision"],
];
const BGS = R.backgrounds.map((b) => b.id);
const FEATS = R.feats.map((f) => f.id);

function choices(c: Character, i: number): Character {
  // a first pass tells the limits; fill the choices from them (some cases leave them empty, to keep the warnings)
  const d = deriveCharacter(c, ALL);
  const CL = d.cls;
  const fill = i % 4 !== 3;
  const out: Character = { ...c };
  const list = d.spell?.list;
  const onList = R.spells.filter((s) => d.onList(s));
  if (fill && list) {
    out.cantrips = onList.filter((s) => s.level === 0).slice(i % 3, (i % 3) + d.cantripLimit).map((s) => s.name);
    const lvl = onList.filter((s) => s.level > 0 && s.level <= d.maxSpellLevel);
    if (d.spellbookLimit) out.spellbook = lvl.slice(0, d.spellbookLimit).map((s) => s.name);
    out.prepared = (d.spellbookLimit ? out.spellbook : lvl.map((s) => s.name)).slice(0, d.preparedLimit);
    if (d.secretsLimit) out.secrets = R.spells.filter((s) => s.level > 0 && s.level <= d.maxSpellLevel && !out.prepared.includes(s.name)).slice(0, d.secretsLimit).map((s) => s.name);
  }
  if (i % 5 === 4) out.cantrips = [...out.cantrips, "Fire Bolt"]; // one too many
  if (fill) {
    const sk = CL.skills.from === "any" ? SKILLS.map((s) => s.id) : (CL.skills.from as string[]);
    out.classSkills = sk.slice(i % 2, (i % 2) + CL.skills.count) as Character["classSkills"];
    out.expertise = [...out.classSkills.slice(0, 2), "thieves"].slice(0, 4);
    out.fightingStyle = stylesFor(CL)[i % Math.max(1, stylesFor(CL).length)]?.id ?? "";
    out.fightingStyle2 = stylesFor(CL)[(i + 1) % Math.max(1, stylesFor(CL).length)]?.id ?? "";
    out.favoredEnemy = FAVORED_ENEMIES[i % 5];
    out.favoredEnemy2 = FAVORED_ENEMIES[(i % 5) + 1];
    out.favoredTerrain = "Forest";
    out.favoredTerrain2 = i % 2 ? "Arctic" : "";
    out.favoredTerrain3 = "Coast";
    out.deftExpertise = out.classSkills[0] ?? "";
    out.metamagic = (CL.sorcery?.metamagic ?? []).slice(i % 2, (i % 2) + d.metamagicLimit).map((m) => m.id);
    out.invocations = CL.invocations ? INVOCATIONS.slice(i % 7, (i % 7) + (CL.invocations[c.level] ?? 0)).map((x) => x.id) : [];
    out.pactBoon = PACT_BOONS[i % PACT_BOONS.length].id;
    out.tomeCantrips = ["Guidance", "Light", i % 2 ? "Mage Hand" : ""];
    out.infusions = CL.infusions ? INFUSIONS.slice(i % 3, (i % 3) + (CL.infusions[c.level] ?? 0)).map((x) => x.id) : [];
    out.styleCantrips = ["Sacred Flame", "Guidance"];
    out.classTools = CL.toolChoice ? Array(CL.toolChoice.count).fill("Lute") : [];
    const sub = d.subclass;
    if (sub?.options) out.subclassOption = sub.options[i % sub.options.length].id;
    if (sub?.skillChoice) out.subclassSkills = SKILLS.slice(3, 3 + sub.skillChoice.count).map((s) => s.id);
    if (sub?.cantripOptions) out.subclassCantrip = sub.cantripOptions[0];
    if (sub?.cantripChoice) out.subclassCantrip = "Light";
    if (sub?.picks) out.subclassPicks = sub.picks.options.slice(i % 2, (i % 2) + 3).map((o) => o.id);
  }
  return out;
}

function cases(): [string, Character][] {
  const out: [string, Character][] = [];
  let i = 0;
  for (const k of R.classes) {
    for (const sub of [{ id: "" }, ...k.subclasses]) {
      for (let level = 1; level <= 10; level++) {
        // every subclass at every level would be ~8,000 cases: each subclass gets 4 levels (rotating), the class all 10 without one
        if (sub.id && (level + i) % 3 !== 0 && level !== 10 && level !== k.subclassLevel) continue;
        i++;
        const [species, lineage] = SPECIES[i % SPECIES.length];
        const base = Object.fromEntries(ABIL.map((a, j) => [a, [15, 14, 13, 12, 10, 8][(j + i) % 6]])) as Character["base"];
        const feat = (n: number) => FEATS[(i * 7 + n * 13) % FEATS.length];
        const laterAsi = Object.fromEntries(asiLevels(k.id).filter((l) => l !== 4).map((l, n) => [l, { feat: n % 2 ? feat(n) : "asi", mode: n % 3 ? "+2" : "+1+1", a: ABIL[(i + n) % 6], b: ABIL[(i + n + 2) % 6], plusOne: ABIL[(i + n + 1) % 6], choices: { skills: ["arcana", "history", "nature"], miList: "Wizard", miAbility: "INT", miCantrips: ["Light", "Mage Hand"], miSpell: "Shield", expertise: "arcana", style: "defense" } }]));
        let c: Character = {
          ...freshCharacter2014(),
          name: `case ${i}`,
          cls: k.id,
          subclass: sub.id,
          level,
          species,
          lineage,
          background: BGS[i % BGS.length],
          base,
          abilityMethod: i % 9 === 0 ? "pointbuy" : "standard",
          legacyAsi: [ABIL[i % 6], ABIL[(i + 1) % 6]],
          customOrigin: i % 11 === 0,
          customAsi: [ABIL[(i + 2) % 6], ABIL[(i + 4) % 6], ABIL[(i + 5) % 6]],
          humanFeat: feat(9),
          humanFeatChoices: { skills: ["stealth"], miList: "Cleric", miAbility: "WIS", miCantrips: ["Guidance", ""], miSpell: "", expertise: "", style: "" },
          speciesSkills: ["perception", "insight"],
          speciesCantrip: "Light",
          speciesTool: "Smith's tools",
          level4Feat: i % 2 ? feat(1) : "asi",
          level4AsiMode: i % 3 ? "+2" : "+1+1",
          level4A: ABIL[i % 6],
          level4B: ABIL[(i + 3) % 6],
          level4PlusOne: ABIL[(i + 1) % 6],
          level4Choices: { skills: ["athletics", "acrobatics", "religion"], miList: "Druid", miAbility: "WIS", miCantrips: ["Druidcraft", "Thorn Whip"], miSpell: i % 2 ? "Sleep" : "", expertise: "athletics", style: i % 2 ? "archery" : "" },
          laterAsi: laterAsi as Character["laterAsi"],
          bonusFeats: i % 13 === 0 ? [{ ...emptyBonusFeat(), feat: feat(4) }, emptyBonusFeat()] : [],
          languages: ["Common", "Elvish", "Dwarvish"].slice(0, 1 + (i % 3)),
          rangerTasha: i % 2 === 0,
          hpRolls: i % 4 === 1 ? [1, 12, 3, 8, 6, 2, 10, 4, 5] : [],
          bgCustomSkills: ["arcana"],
          inventory: KITS[i % KITS.length].map((x) => ({ ...x })),
          coins: { cp: 0, sp: 30, ep: 0, gp: i % 2 ? 15 : 0, pp: 0 },
          play: i % 10 === 7 ? ({ exhaustion: 1 + (i % 6) } as Character["play"]) : undefined,
        };
        c = choices(c, i);
        out.push([`2014 ${k.id}${sub.id ? `/${sub.id}` : ""} L${level} #${i}`, c]);
      }
    }
  }
  // a few with only the PHB allowed (book warnings, Tasha's options off)
  for (const [name, c] of out.slice(0, out.length).filter((_, j) => j % 25 === 0)) out.push([`${name} PHB-only`, { ...c, name: `${c.name} phb` }]);
  // 2024 Sorcerer
  for (let level = 1; level <= 5; level++)
    for (const [j, bg] of RULES["2024"].backgrounds.entries()) {
      if ((j + level) % 2) continue;
      out.push([`2024 sorcerer L${level} ${bg.id}`, { ...defaultCharacter(), level, background: bg.id, bgAsiMode: j % 2 ? "1-1-1" : "2-1", species: RULES["2024"].species[j % RULES["2024"].species.length].id }]);
    }
  return out;
}

// What a case's result looks like on paper: the rules and class/species objects are inputs, so only their ids.
const REF = new Set(["rules", "cls", "species", "lineage", "bg", "subclass", "subOption", "spell", "def", "SP"]);
const text = (d: object) =>
  JSON.stringify(d, (k, v) => (REF.has(k) && v && typeof v === "object" ? `#${v.id ?? v.list ?? "?"}` : typeof v === "function" ? undefined : v));

const results: Record<string, string> = {};
for (const [name, c] of cases()) {
  const books = name.endsWith("PHB-only") ? ["PHB14"] : c.edition === "2024" ? ["PHB24", "PHB14", "XGE"] : ALL;
  results[name] = text(deriveCharacter(c, books));
}
const hash = (s: string) => createHash("sha1").update(s).digest("hex").slice(0, 12);
if (process.argv.includes("compare")) {
  const before: Record<string, string> = JSON.parse(fs.readFileSync(OUT, "utf8"));
  let diff = 0;
  // `--new-fields-ok`: fields the old sheet didn't have at all (a new feature adding output) don't count as a change.
  const newOk = process.argv.includes("--new-fields-ok");
  const added = new Set<string>();
  for (const [k, v] of Object.entries(results)) {
    if (before[k] === v) continue;
    if (newOk && before[k]) {
      const a = JSON.parse(before[k]), b = JSON.parse(v);
      for (const x of Object.keys(b)) if (!(x in a)) (added.add(x), delete b[x]);
      if (JSON.stringify(a) === JSON.stringify(b)) continue;
    }
    diff++;
    // `--each`: one line per value that changed, for every sheet
    if (process.argv.includes("--each")) {
      const walk = (a: unknown, b: unknown, at: string) => {
        if (JSON.stringify(a) === JSON.stringify(b)) return;
        if (a && b && typeof a === "object" && typeof b === "object") for (const x of new Set([...Object.keys(a), ...Object.keys(b)])) walk((a as Record<string, unknown>)[x], (b as Record<string, unknown>)[x], `${at}.${x}`);
        else console.log(`${k} ${at}: ${JSON.stringify(a)?.slice(0, 300)} -> ${JSON.stringify(b)?.slice(0, 300)}`);
      };
      walk(JSON.parse(before[k] ?? "{}"), JSON.parse(v), "");
    } else if (diff <= 5) {
      const a = JSON.parse(before[k] ?? "{}"), b = JSON.parse(v);
      const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((x) => JSON.stringify(a[x]) !== JSON.stringify(b[x]));
      console.log(`DIFF ${k}: ${keys.join(", ")}`);
      for (const x of keys.slice(0, 3)) console.log(`  ${x}:\n    before ${JSON.stringify(a[x])?.slice(0, 400)}\n    after  ${JSON.stringify(b[x])?.slice(0, 400)}`);
    }
  }
  const missing = Object.keys(before).filter((k) => !(k in results)).length;
  console.log(`${Object.keys(results).length} cases, ${diff} differ, ${missing} missing${added.size ? ` (new fields left out: ${[...added].join(", ")})` : ""}`);
  process.exit(diff || missing ? 1 : 0);
} else {
  fs.mkdirSync("scripts/out", { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(results));
  const warns = Object.values(results).reduce((s, v) => s + (JSON.parse(v).warnings?.length ?? 0), 0);
  console.log(`${Object.keys(results).length} cases written to ${OUT} (${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB, ${warns} warnings), fingerprint ${hash(Object.values(results).join())}`);
}
void newId;
