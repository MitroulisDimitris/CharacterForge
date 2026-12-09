// After moving CSS rules between files (the styles/ split, 2026-12-09): lists the pairs of rules whose order changed
// and that could fight over the same property on the same element. Order only matters between two rules when they
// set the same property (or one sets a shorthand of the other), with the same !important, the same specificity, and
// their selectors can match one element. "Can match one element" is judged from the class names the app's code
// actually puts together on one element (className strings in src/**/*.tsx).
//   node scripts/css-order-check.mjs <before.css> <after.css>
import fs from "fs";
import path from "path";
import postcss from "postcss";

const [beforeFile, afterFile] = process.argv.slice(2);
/** --strong: only pairs whose subjects share a class or are the same compound (the same element styled in two places). */
const STRICT = process.argv.includes("--strict");
const STRONG = STRICT || process.argv.includes("--strong");

// ---- class names that appear together on one element (static className strings and templates) ----
const together = [];
const walk = (d) => {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.tsx?$/.test(f)) {
      const src = fs.readFileSync(p, "utf8");
      for (const m of src.matchAll(/className=\{?(["'`])([\s\S]*?)\1/g)) together.push(new Set(m[2].replace(/\$\{[^}]*\}/g, " ").match(/[a-zA-Z][\w-]*/g) ?? []));
      for (const m of src.matchAll(/className=\{`([\s\S]*?)`\}/g)) {
        const words = new Set([...m[1].matchAll(/[a-zA-Z][\w-]*/g)].map((x) => x[0]));
        together.push(words);
      }
    }
  }
};
walk("src");
const coOccur = (classes) => classes.length <= 1 || together.some((s) => classes.every((c) => s.has(c)));

// ---- selectors ----
function splitTop(sel) {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of sel) {
    if (ch === "(" ) depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function specificity(sel) {
  // [ids, classes+attrs+pseudo-classes, types+pseudo-elements]; :is/:not/:has take their most specific argument, :where 0
  let s = sel, a = 0, b = 0, c = 0;
  s = s.replace(/:(is|not|has)\(((?:[^()]|\([^()]*\))*)\)/g, (_, _f, inner) => {
    const best = splitTop(inner).map(specificity).sort((x, y) => y[0] - x[0] || y[1] - x[1] || y[2] - x[2])[0] ?? [0, 0, 0];
    a += best[0]; b += best[1]; c += best[2];
    return "";
  });
  s = s.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, "");
  s = s.replace(/\[[^\]]*\]/g, () => (b++, ""));
  s = s.replace(/::[\w-]+(\([^)]*\))?/g, () => (c++, ""));
  s = s.replace(/:[\w-]+(\([^)]*\))?/g, () => (b++, ""));
  s = s.replace(/#[\w-]+/g, () => (a++, ""));
  s = s.replace(/\.[\w-]+/g, () => (b++, ""));
  for (const t of s.split(/[\s>+~]+/)) if (/^[a-zA-Z][\w-]*$/.test(t)) c++;
  return [a, b, c];
}
/** The last compound (the element the rule styles): its tag, classes, pseudo-element. */
function subject(sel) {
  const parts = sel.replace(/\([^)]*\)/g, "()").split(/\s*[\s>+~]\s*/).filter(Boolean);
  const last = parts[parts.length - 1] ?? "";
  return {
    last,
    tag: (last.match(/^[a-zA-Z][\w-]*/) ?? [""])[0].toLowerCase(),
    classes: [...last.matchAll(/\.([\w-]+)/g)].map((m) => m[1]),
    pseudoEl: (last.match(/::?(before|after|placeholder|marker|selection|backdrop|-webkit-[\w-]+)/) ?? [""])[0].replace(/^::?/, ""),
  };
}
const FAMILY = { inset: ["top", "right", "bottom", "left"], gap: ["row-gap", "column-gap"], "place-items": ["align-items", "justify-items"], "place-content": ["align-content", "justify-content"], "place-self": ["align-self", "justify-self"], overflow: ["overflow-x", "overflow-y"], flex: ["flex-grow", "flex-shrink", "flex-basis"], grid: ["grid-template-columns", "grid-template-rows", "grid-template-areas"], "grid-template": ["grid-template-columns", "grid-template-rows", "grid-template-areas"], font: ["font-size", "font-family", "font-weight", "font-style", "line-height"] };
const clash = (p, q) => {
  if (p === q) return true;
  if (q.startsWith(p + "-") || p.startsWith(q + "-")) return true;
  return (FAMILY[p] ?? []).includes(q) || (FAMILY[q] ?? []).includes(p);
};

// ---- rules in order ----
function entries(file) {
  const list = [];
  let n = 0;
  const seen = new Map();
  for (const f of sources(file)) {
  const root = postcss.parse(fs.readFileSync(f, "utf8"));
  root.walkRules((r) => {
    if (r.parent?.type === "atrule" && /keyframes/.test(r.parent.name)) return;
    const ctx = [];
    for (let p = r.parent; p && p.type !== "root"; p = p.parent) ctx.unshift(`@${p.name} ${p.params}`);
    const body = r.nodes.filter((d) => d.type === "decl").map((d) => `${d.prop}:${d.value}${d.important ? "!" : ""}`).join(";");
    const id0 = `${ctx.join(" ")}|${r.selector}|${body}`;
    const k = (seen.get(id0) ?? 0) + 1;
    seen.set(id0, k);
    list.push({ id: `${id0}#${k}`, order: n++, ctx: ctx.join(" "), selectors: splitTop(r.selector), decls: r.nodes.filter((d) => d.type === "decl"), where: `${path.basename(f)}:${r.source.start.line}` });
  });
  }
  return list;
}
/** The CSS files to read: a plain file, or an index.css's @imports in order. */
function sources(file) {
  const text = fs.readFileSync(file, "utf8");
  const imports = [...text.matchAll(/@import\s+"([^"]+)"/g)].map((m) => path.join(path.dirname(file), m[1]));
  return imports.length ? imports : [file];
}
const before = entries(beforeFile);
const after = entries(afterFile);
const posAfter = new Map(after.map((e) => [e.id, e.order]));
const missing = before.filter((e) => !posAfter.has(e.id));
if (missing.length || before.length !== after.length) {
  console.log(`rules before ${before.length}, after ${after.length}, missing ${missing.length}`);
  for (const m of missing.slice(0, 5)) console.log("  missing:", m.id.slice(0, 200));
}

// Pairs that changed order: compare each rule with every rule (by selector subject, to keep it fast).
const flat = [];
for (const e of before)
  for (const s of e.selectors) {
    const sub = subject(s);
    for (const d of e.decls) flat.push({ e, s, sub, spec: specificity(s).join(","), prop: d.prop, value: d.value, imp: !!d.important });
  }
// group by pseudo-element + tag/classes "bucket": two subjects can only match one element if one's classes ⊆ an element's classes with the other's
const issues = new Map();
const byProp = new Map();
for (const x of flat) {
  // the property's family: longhands share their shorthand's group (row-gap with gap, align-items with place-items…)
  const fam = /^(top|right|bottom|left)$/.test(x.prop) ? "inset" : /^(row|column)-gap$/.test(x.prop) ? "gap" : /^(align|justify)-(items|content|self)$/.test(x.prop) ? "place" : x.prop === "line-height" ? "font" : x.prop.split("-")[0];
  if (!byProp.has(fam)) byProp.set(fam, []);
  byProp.get(fam).push(x);
}
let checked = 0;
for (const group of byProp.values()) {
  for (let i = 0; i < group.length; i++) {
    const A = group[i];
    for (let j = i + 1; j < group.length; j++) {
      const B = group[j];
      if (A.e === B.e) continue;
      if (A.imp !== B.imp || A.spec !== B.spec || !clash(A.prop, B.prop) || A.value === B.value) continue;
      if (A.sub.pseudoEl !== B.sub.pseudoEl) continue;
      if (A.sub.tag && B.sub.tag && A.sub.tag !== B.sub.tag) continue;
      const flipped = Math.sign(A.e.order - B.e.order) !== Math.sign(posAfter.get(A.e.id) - posAfter.get(B.e.id));
      if (!flipped) continue;
      checked++;
      if (!coOccur([...new Set([...A.sub.classes, ...B.sub.classes])])) continue;
      // strong: the two subjects share a class, or (no classes on either) the two selectors share an ancestor class
      const shareSubject = A.sub.classes.some((c) => B.sub.classes.includes(c));
      const ancestors = (s) => new Set([...s.matchAll(/\.([\w-]+)/g)].map((m) => m[1]));
      const shareAncestor = !A.sub.classes.length && !B.sub.classes.length && [...ancestors(A.s)].some((c) => ancestors(B.s).has(c));
      if (STRONG && !shareSubject && !shareAncestor) continue;
      // strict: one selector is a variant of the other: the element's classes and the ancestor classes of one are a
      // subset of the other's (the same rule repeated, a theme or :hover version of it, a media-query version)
      const anc = (x) => new Set([...x.s.replace(x.sub.last, "").matchAll(/\.([\w-]+)/g)].map((m) => m[1]));
      const sub = (p, q) => [...p].every((c) => q.has(c));
      const subjA = new Set(A.sub.classes), subjB = new Set(B.sub.classes);
      const variant = (subjA.size || subjB.size) && (sub(subjA, subjB) || sub(subjB, subjA)) && (sub(anc(A), anc(B)) || sub(anc(B), anc(A)));
      if (STRICT && !variant) continue;
      const key = [A.e.id, B.e.id].sort().join("  VS  ");
      if (!issues.has(key)) issues.set(key, { a: A, b: B, props: new Set() });
      issues.get(key).props.add(`${A.prop}: ${A.value}  /  ${B.prop}: ${B.value}`);
    }
  }
}
console.log(`${before.length} rules; ${checked} order flips between competing declarations; ${issues.size} pairs whose selectors can share an element:`);
// --json <file>: the pairs (selectors without pseudo-elements) for scripts/qa-css-compare.mjs to test on real pages
const jsonAt = process.argv.indexOf("--json");
if (jsonAt > 0) {
  const bare = (s) => s.replace(/::?(before|after|placeholder|marker|selection|backdrop|-webkit-[\w-]+)(\([^)]*\))?/g, "");
  fs.writeFileSync(process.argv[jsonAt + 1], JSON.stringify([...issues.values()].map(({ a, b }) => ({ a: bare(a.s), b: bare(b.s), where: `${a.e.where} / ${b.e.where}` }))));
}
for (const { a, b, props } of issues.values()) {
  const [first, second] = a.e.order < b.e.order ? [a, b] : [b, a];
  const now = (x) => after.find((e) => e.id === x.e.id)?.where;
  console.log(`\n- before: "${first.s}"${first.e.ctx ? ` (${first.e.ctx})` : ""} [${first.e.where} → ${now(first)}] then "${second.s}"${second.e.ctx ? ` (${second.e.ctx})` : ""} [${second.e.where} → ${now(second)}] [${first.spec}]`);
  for (const p of [...props].slice(0, 3)) console.log(`    ${p}`);
}
