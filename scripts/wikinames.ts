// Writes scripts/out/wiki-names.json: the names the Wiki has per section, for scripts/wikicoverage.py (docs/wiki-complete.md task 9).
//   npx vite-node scripts/wikinames.ts
import fs from "fs";
import { RULES } from "../src/systems/dnd5e/rules";
import { BOOK_ITEMS } from "../src/bookItems";
import { RULE_BOOK, RULE_PAGES } from "../src/wiki";
import { INVOCATIONS, INFUSIONS, PACT_BOONS } from "../src/systems/dnd5e/data2014/warlock";

const R = RULES["2014"];
const out = {
  bookItems: BOOK_ITEMS.map((i) => i.name),
  spells: R.spells.map((s) => s.name),
  feats: R.feats.map((f) => f.name),
  races: R.species.flatMap((s) => [s.name, ...(s.lineages ?? []).map((l) => l.name)]),
  backgrounds: R.backgrounds.map((b) => b.name),
  classes: R.classes.map((c) => c.name),
  subclasses: R.classes.flatMap((c) => c.subclasses.map((s) => s.name)),
  invocations: [...INVOCATIONS, ...PACT_BOONS].map((i) => i.name),
  infusions: INFUSIONS.map((i) => i.name),
  rulePages: [...RULE_PAGES.map((r) => r.name), ...RULE_BOOK.map((r) => r.name)],
};
fs.mkdirSync("scripts/out", { recursive: true });
fs.writeFileSync("scripts/out/wiki-names.json", JSON.stringify(out, null, 1));
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.length}`).join(", "));
