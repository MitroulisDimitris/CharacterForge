// Part of deriveCharacter (derive.ts): how many languages the character may know, and its tools.
import { featIn } from "../rules";
import type { ClassPicks, ClassView, Ctx } from "./context";
import { classSection, enemiesAt, type Breakdown, type BreakdownLine, type FeatEntry } from "./types";
import { overLimit } from "./overLimit";
import { classPicks } from "./context";
import { MC_PROFICIENCIES } from "../data2014/multiclass";

export function languagesAndTools(x: Ctx, k: ClassView, feats: FeatEntry[], { deftExplorer }: ClassPicks, more: ClassView[] = []) {
  const { c, R, is2014, species, lineage, bg, warnings } = x;
  const { def: CL, subclass, active: subclassActive } = k;
  const level = k.level;
  const subclassLanguages = subclassActive ? (subclass!.languages ?? []) : [];
  const classLanguages = CL.languages ?? [];
  // each part with where it comes from, for the (i) on the to-do
  const lines: BreakdownLine[] = [];
  const add = (label: string, value: number) => value && lines.push({ label, value });
  if (species.languages) add(species.name, species.languages.length + (species.extraLanguages ?? 0) + (lineage?.extraLanguages ?? 0));
  else add("Every character", 3);
  if (is2014) add(`${bg.name} background`, bg.custom ? Math.min(2, Math.max(0, c.bgCustomLanguages)) : (bg.languages ?? 0));
  add(CL.name, classLanguages.length);
  if (subclassActive) add(subclass!.name, subclassLanguages.length + (subclass!.extraLanguages ?? 0));
  if (CL.choices?.includes("favoredEnemy") && !deftExplorer) add("Favored Enemy", enemiesAt(level));
  if (deftExplorer) add("Deft Explorer", 2);
  // Multiclassing: an added class's languages (Druidic, Thieves' Cant), its subclass's, Favored Enemy / Deft Explorer.
  const moreLanguages: [string, string][] = [];
  for (const m of more) {
    const mp = classPicks(x, m);
    for (const l of m.def.languages ?? []) moreLanguages.push([l, m.def.name]);
    if (m.active) for (const l of m.subclass!.languages ?? []) moreLanguages.push([l, m.subclass!.name]);
    add(m.def.name, (m.def.languages ?? []).length);
    if (m.active) add(m.subclass!.name, (m.subclass!.languages ?? []).length + (m.subclass!.extraLanguages ?? 0));
    if (m.def.choices?.includes("favoredEnemy") && !mp.deftExplorer) add("Favored Enemy", enemiesAt(m.level));
    if (mp.deftExplorer) add("Deft Explorer", 2);
  }
  for (const f of feats) add(featIn(R, f.id).name, featIn(R, f.id).languages ?? 0);
  const languageLimit = lines.reduce((s, l) => s + l.value, 0);
  const languagesBd: Breakdown = { title: "Languages you can know", lines, total: String(languageLimit), notes: [] };
  if (c.languages.length < languageLimit) warnings.push({ level: "info", tab: "skills", section: "languages", text: `You can know ${languageLimit} languages; ${c.languages.length} chosen.` });
  if (c.languages.length > languageLimit) warnings.push({ level: "warn", tab: "skills", section: "languages", text: `${c.languages.length} languages chosen but only ${languageLimit} allowed.`, info: overLimit(languagesBd, c.languages.length, languageLimit) });
  for (const [l, from] of moreLanguages) if (!c.languages.includes(l)) warnings.push({ level: "info", tab: "skills", section: "languages", text: `${from} lets you speak ${l}; add it to your languages.` });
  for (const l of [...subclassLanguages, ...classLanguages]) if (!c.languages.includes(l)) warnings.push({ level: "info", tab: "skills", section: "languages", text: `${l === "Druidic" || l === "Thieves' Cant" ? CL.name : subclass?.name} lets you speak ${l}; add it to your languages.` });
  const speciesTool = species.toolChoice?.includes(c.speciesTool ?? "") ? c.speciesTool! : "";
  if (species.toolChoice && !speciesTool)
    warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `${species.name}: choose your tool proficiency (${species.toolChoice.join(", ").toLowerCase()}).` });
  // An added class: the Multiclassing table's tools, the Bard's one instrument, its subclass's tools.
  const moreTools = more.flatMap((m) => [...(MC_PROFICIENCIES[m.def.id]?.tools ?? []), ...(MC_PROFICIENCIES[m.def.id]?.instrument ? m.c.classTools.slice(0, 1) : []), ...(m.active ? (m.subclass!.tools ?? []) : [])]);
  const toolList = [bg.custom ? c.bgCustomTools : bg.tools, speciesTool, ...CL.tools, ...c.classTools.slice(0, CL.toolChoice?.count ?? 0), ...(subclassActive ? (subclass!.tools ?? []) : []), ...moreTools, c.extraTools].filter(Boolean);
  const tools = [...new Set(toolList)].join(", ");
  if (CL.toolChoice && c.classTools.filter(Boolean).length < CL.toolChoice.count)
    warnings.push({ level: "warn", tab: "class", section: "tools", text: `${CL.name}: choose ${CL.toolChoice.label.toLowerCase()}.` });
  for (const m of more)
    if (MC_PROFICIENCIES[m.def.id]?.instrument && !m.c.classTools.filter(Boolean).length)
      warnings.push({ level: "warn", tab: "class", section: classSection(m, "tools"), text: `${m.def.name}: choose a musical instrument.` });
  return { languageLimit, languagesBd, tools };
}
