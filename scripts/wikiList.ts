// Writes scripts/out/wiki-entries.json: the Wiki's feats, races (with subraces), backgrounds and classes with their book,
// for scripts/entrytext.py and classtext.py (docs/wiki-complete.md tasks 6 and 5).   npx vite-node scripts/wikiList.ts
import fs from "fs";
import { RULES } from "../src/systems/dnd5e/rules";
import { refOf } from "../src/wikiRefs";

const R = RULES["2014"];
const page = (key: string) => Number(/page (\d+)/.exec(refOf(key) ?? "")?.[1]) || undefined;
const out = {
  feats: R.feats.map((f) => ({ key: `feat:${f.id}`, name: f.name, book: f.book, page: page(`feat:${f.id}`) })),
  races: R.species.map((s) => ({ key: `race:${s.id}`, name: s.name, book: s.book, page: page(`race:${s.id}`), lineages: (s.lineages ?? []).map((l) => l.name), traits: [...new Set([...s.traits.map((t) => t.name), ...(s.lineages ?? []).flatMap((l) => (l as { traits?: { name: string }[] }).traits?.map((t) => t.name) ?? [])])] })),
  backgrounds: R.backgrounds.map((b) => ({ key: `bg:${b.id}`, name: b.name, book: b.book, page: page(`bg:${b.id}`) })),
  // Task 5: classes and their subclasses (scripts/classtext.py)
  classes: R.classes.map((c) => ({
    key: `class:${c.id}`,
    id: c.id,
    name: c.name,
    book: c.book,
    page: page(`class:${c.id}`),
    subclassLabel: c.subclassLabel,
    subclasses: c.subclasses.map((s) => ({ key: `sub:${c.id}:${s.id}`, name: s.name, book: s.book, page: page(`sub:${c.id}:${s.id}`) })),
  })),
};
fs.mkdirSync("scripts/out", { recursive: true });
fs.writeFileSync("scripts/out/wiki-entries.json", JSON.stringify(out, null, 1));
console.log(out.feats.length, "feats,", out.races.length, "races,", out.backgrounds.length, "backgrounds,", out.classes.length, "classes");
