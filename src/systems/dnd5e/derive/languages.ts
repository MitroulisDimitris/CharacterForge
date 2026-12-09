// Part of deriveCharacter (derive.ts): how many languages the character may know, and its tools.
import { featIn } from "../rules";
import type { ClassPicks, ClassView, Ctx } from "./context";
import type { FeatEntry } from "./types";

export function languagesAndTools(x: Ctx, k: ClassView, feats: FeatEntry[], { deftExplorer }: ClassPicks) {
  const { c, R, is2014, species, lineage, bg, warnings } = x;
  const { def: CL, subclass, active: subclassActive } = k;
  const level = k.level;
  const subclassLanguages = subclassActive ? (subclass!.languages ?? []) : [];
  const classLanguages = CL.languages ?? [];
  let languageLimit = species.languages ? species.languages.length + (species.extraLanguages ?? 0) + (lineage?.extraLanguages ?? 0) : 3;
  if (is2014) languageLimit += bg.custom ? Math.min(2, Math.max(0, c.bgCustomLanguages)) : (bg.languages ?? 0);
  languageLimit += subclassLanguages.length + classLanguages.length;
  if (subclassActive) languageLimit += subclass!.extraLanguages ?? 0;
  if (CL.choices?.includes("favoredEnemy") && !deftExplorer) languageLimit += level >= 6 ? 2 : 1;
  if (deftExplorer) languageLimit += 2;
  for (const f of feats) languageLimit += featIn(R, f.id).languages ?? 0;
  if (c.languages.length < languageLimit) warnings.push({ level: "info", tab: "skills", section: "languages", text: `You can know ${languageLimit} languages; ${c.languages.length} chosen.` });
  if (c.languages.length > languageLimit) warnings.push({ level: "warn", tab: "skills", section: "languages", text: `${c.languages.length} languages chosen but only ${languageLimit} allowed.` });
  for (const l of [...subclassLanguages, ...classLanguages]) if (!c.languages.includes(l)) warnings.push({ level: "info", tab: "skills", section: "languages", text: `${l === "Druidic" || l === "Thieves' Cant" ? CL.name : subclass?.name} lets you speak ${l}; add it to your languages.` });
  const speciesTool = species.toolChoice?.includes(c.speciesTool ?? "") ? c.speciesTool! : "";
  if (species.toolChoice && !speciesTool)
    warnings.push({ level: "warn", tab: "species", section: "species-choices", text: `${species.name}: choose your tool proficiency (${species.toolChoice.join(", ").toLowerCase()}).` });
  const toolList = [bg.custom ? c.bgCustomTools : bg.tools, speciesTool, ...CL.tools, ...c.classTools.slice(0, CL.toolChoice?.count ?? 0), ...(subclassActive ? (subclass!.tools ?? []) : []), c.extraTools].filter(Boolean);
  const tools = [...new Set(toolList)].join(", ");
  if (CL.toolChoice && c.classTools.filter(Boolean).length < CL.toolChoice.count)
    warnings.push({ level: "warn", tab: "class", section: "tools", text: `${CL.name}: choose ${CL.toolChoice.label.toLowerCase()}.` });
  return { languageLimit, tools };
}
