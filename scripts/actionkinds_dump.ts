// Dumps every 2014 feature the sheet can show (class, subclass, species and lineage traits, feats, backgrounds, metamagic, maneuvers, invocations,
// infusions, fighting styles, pact boons) as JSON for scripts/actionkinds.py.   npx vite-node scripts/actionkinds_dump.ts > scripts/out/features.json
import { RULES } from "../src/systems/dnd5e/rules";
import { INVOCATIONS, PACT_BOONS, INFUSIONS } from "../src/systems/dnd5e/data2014/warlock";
const R: any = RULES["2014"];
const out: any[] = [];
const add = (kind: string, ctx: string, f: any, keys: string[] = []) => out.push({ kind, ctx, keys, name: f.name, level: f.level ?? null, source: f.source ?? null, text: f.text ?? "", uses: f.uses ?? null });
for (const c of R.classes) {
  for (const f of c.features) add("class", c.name, f, [`class:${c.id}`, `opt:${c.id}`]);
  for (const s of c.subclasses) {
    for (const f of s.features) add("subclass", `${c.name} / ${s.name}`, f, [`sub:${c.id}:${s.id}`, `opt:${c.id}`]);
    for (const o of s.options ?? []) add("suboption", `${c.name} / ${s.name} / ${o.name}`, { name: o.name, text: o.text ?? "" }, [`sub:${c.id}:${s.id}`]);
    for (const o of s.picks?.options ?? []) add("subpick", `${c.name} / ${s.name} / ${s.picks.label}`, { name: o.name, text: o.text ?? "" }, [`sub:${c.id}:${s.id}`]);
  }
  for (const m of c.sorcery?.metamagic ?? []) add("metamagic", c.name, { name: m.name, text: m.text, source: m.cost }, [`class:${c.id}`, `opt:${c.id}`]);
  for (const m of c.maneuvers ?? []) add("maneuver", c.name, m, [`class:${c.id}`]);
}
for (const s of R.species) {
  for (const t of s.traits) add("species", s.name, t, [`race:${s.id}`]);
  for (const l of s.lineages ?? []) add("lineage", `${s.name} / ${l.name}`, { name: l.name, text: l.text ?? "" }, [`race:${s.id}`]);
}
for (const b of R.backgrounds) if (b.feature) add("background", b.name, b.feature, [`bg:${b.id}`]);
for (const f of R.feats) add("feat", f.name, f, [`feat:${f.id}`]);
for (const i of INVOCATIONS) add("invocation", "Warlock", i, ["class:warlock", "opt:warlock"]);
for (const i of PACT_BOONS) add("pactboon", "Warlock", i, ["class:warlock"]);
for (const i of INFUSIONS) add("infusion", "Artificer", i, ["class:artificer", "opt:artificer"]);
console.log(JSON.stringify(out));
