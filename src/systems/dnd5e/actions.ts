// The Actions tab's rows (user feedback 2026-12-05, plan docs/actions-tab.md): what this character can do on a turn, by kind
// (action, bonus action, reaction, free, boosts), what each costs and whether it can be done right now (pools left,
// conditions). A pure function over the derived sheet; no state of its own (no turn tracker).
import { ACTION_KINDS, type ActionCost, type ActionInfo, type ActionKind } from "./data2014/actionKinds";
import { STANDARD_ACTIONS } from "./data2014/standardActions";
import { availableOf } from "../../resources";
import { CONDITIONS, EXHAUSTION } from "../../live";
import type { ResourcePool } from "../types";
import type { Character } from "./character";
import type { Attack, Derived, SpellRow } from "./derive";
import type { Feature } from "./data/core";
import { classRolls, type ClassRoll } from "./rollSpecs";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The pool each kind of cost spends (ids from resources.ts). */
const POOL_ID: Record<string, string> = { ki: "f-ki", sorcery: "sorcery", superiority: "f-combat-superiority", psi: "f-psionic-power", channel: "f-channel-divinity" };
const COST_WORD: Record<string, [string, string]> = {
  ki: ["ki point", "ki points"],
  sorcery: ["sorcery point", "sorcery points"],
  superiority: ["superiority die", "superiority dice"],
  psi: ["Psionic Energy die", "Psionic Energy dice"],
  channel: ["use of Channel Divinity", "uses of Channel Divinity"],
};

export type RowType = "attack" | "feature" | "standard";
export interface ActionRow {
  id: string;
  type: RowType;
  name: string;
  kind: ActionKind;
  /** The class, subclass, race or feat it comes from; for standard actions the book page. */
  source: string;
  /** One or more paragraphs: our feature text, or the book's words for standard actions. */
  text: string[];
  note?: string;
  /** "1 ki point", "2 sorcery points". */
  cost?: string;
  /** The pool a use comes out of, with what is left. */
  pool?: { id: string; label: string; left: number; max: number; refresh: "short" | "long" };
  /** False when it can't be done right now; `why` says why. */
  ok: boolean;
  why?: string;
  /** Short chips on the row ("Disadvantage"). */
  tags: string[];
  attack?: Attack;
  rolls?: ClassRoll[];
}

export interface SpellOption {
  row: SpellRow;
  kind: "action" | "bonus" | "reaction";
  ok: boolean;
  why?: string;
  tags: string[];
  attack?: Attack;
}

export interface TurnEffect {
  id: string;
  name: string;
  text: string;
}

export interface ActionGroup {
  rows: ActionRow[];
  spells: SpellOption[];
  /** The book's rule that goes with the group (casting a spell as a bonus action). */
  tip?: string;
}

export interface ActionsView {
  /** Set when the character can't take actions or reactions right now. */
  blocked: string | null;
  effects: TurnEffect[];
  /** "You attack twice when you take the Attack action". */
  attackNote: string | null;
  action: ActionGroup;
  bonus: ActionGroup;
  reaction: ActionGroup;
  free: ActionGroup;
  boost: ActionGroup;
  /** Things anyone can try, folded on the tab. */
  always: ActionRow[];
}

const CANT_ACT = new Set(["incapacitated", "paralyzed", "petrified", "stunned", "unconscious"]);
const CANT_MOVE = new Set(["paralyzed", "petrified", "stunned", "unconscious"]);
const SPEED_ZERO = new Set(["grappled", "restrained"]);
const ATTACK_DISADV = new Set(["blinded", "frightened", "poisoned", "prone", "restrained"]);

const conditionName = (id: string) => CONDITIONS.find((x) => x.id === id)?.name ?? id;

/** What a condition or exhaustion level changes about the turn (from the plain-words condition texts of the sheet). */
export function turnEffects(c: Character): TurnEffect[] {
  const out: TurnEffect[] = [];
  for (const id of c.play?.conditions ?? []) {
    const cond = CONDITIONS.find((x) => x.id === id);
    if (!cond || id === "concentrating" || id === "deafened") continue;
    out.push({ id, name: cond.name, text: cond.text });
  }
  const ex = c.play?.exhaustion ?? 0;
  if (ex > 0) out.push({ id: "exhaustion", name: `Exhaustion ${ex}`, text: EXHAUSTION.slice(1, ex + 1).join(". ") + "." });
  return out;
}

const keyOf = (f: Feature): ActionInfo | undefined => {
  const src = (f.source ?? "").replace(/\s+\d+$/, "");
  const bare = f.name.replace(/^(Metamagic|Infusion|Invocation|Maneuver): /, "");
  const after = f.name.includes(": ") ? f.name.slice(f.name.indexOf(": ") + 2) : "";
  return ACTION_KINDS[`${f.name}|${src}`] ?? ACTION_KINDS[f.name] ?? ACTION_KINDS[bare] ?? (after ? ACTION_KINDS[after] : undefined);
};

const costText = (cost: ActionCost): string => {
  const [one, many] = COST_WORD[cost.pool] ?? [cost.pool, cost.pool];
  if (cost.n === "level") return `${many} = spell level`;
  return `${cost.n} ${cost.n === 1 ? one : many}`;
};

export function actionsOf(c: Character, d: Derived, pools: ResourcePool[]): ActionsView {
  const effects = turnEffects(c);
  const ids = new Set((c.play?.conditions ?? []));
  const ex = c.play?.exhaustion ?? 0;
  const stopper = [...ids].find((x) => CANT_ACT.has(x));
  const blocked = stopper ? `${conditionName(stopper)}: you can't take actions or reactions.` : null;
  const immobile = [...ids].find((x) => CANT_MOVE.has(x));
  const speedZero = immobile ?? [...ids].find((x) => SPEED_ZERO.has(x)) ?? (ex >= 5 ? "exhaustion" : undefined);
  const disadv = [...ids].filter((x) => ATTACK_DISADV.has(x)).map(conditionName);
  if (ex >= 3) disadv.push("Exhaustion");
  const advTags = ids.has("invisible") ? ["Advantage (invisible)"] : [];
  const attackTags = [...(disadv.length ? [`Disadvantage (${disadv.join(", ")})`] : []), ...advTags];

  const poolBy = new Map(pools.map((p) => [p.id, p]));
  const poolOf = (name: string, cost?: ActionCost) => {
    const id = cost ? POOL_ID[cost.pool] : name.startsWith("Channel Divinity") ? POOL_ID.channel : `f-${slug(name)}`;
    const p = id ? poolBy.get(id) : undefined;
    return p ? { id: p.id, label: p.label, left: availableOf(c, p), max: p.max, refresh: p.refresh } : undefined;
  };
  const gate = (kind: ActionKind, pool: ActionRow["pool"], cost?: ActionCost): { ok: boolean; why?: string } => {
    if (blocked && kind !== "boost") return { ok: false, why: blocked };
    if (blocked && kind === "boost") return { ok: false, why: blocked };
    if (pool) {
      const need = cost && typeof cost.n === "number" ? cost.n : 1;
      if (pool.left < need) return { ok: false, why: pool.refresh === "short" ? `Used up: back after a short rest.` : `Used up: back after a long rest.` };
    }
    return { ok: true };
  };

  const groups: Record<ActionKind, ActionGroup> = {
    action: { rows: [], spells: [] },
    bonus: { rows: [], spells: [] },
    reaction: { rows: [], spells: [] },
    free: { rows: [], spells: [] },
    boost: { rows: [], spells: [] },
  };
  const taken = new Set<string>();
  const rolls = classRolls(d);
  const rollsFor = (name: string) => rolls.filter((r) => r.name === name || r.name.startsWith(name + " (") || (name.includes(": ") && r.name === name.slice(name.indexOf(": ") + 2)));

  // ---- features, trackers and the options they open
  for (const g of d.featureGroups)
    for (const f of g.items) {
      const info = keyOf(f);
      if (!info) continue;
      const rowsOf: { name: string; kind: ActionKind; cost?: ActionCost; note?: string; text: string[]; own: boolean }[] = [];
      if (info.kind) rowsOf.push({ name: f.name, kind: info.kind, cost: info.cost, note: info.note, text: [f.text], own: true });
      for (const o of info.options ?? []) rowsOf.push({ name: o.name, kind: o.kind, cost: o.cost, note: o.note, text: [], own: false });
      for (const r of rowsOf) {
        const id = `${r.own ? "f" : "o"}:${r.name}`;
        if (taken.has(id)) continue;
        taken.add(id);
        const pool = poolOf(r.own ? f.name : f.name, r.cost);
        const g2 = gate(r.kind, pool, r.cost);
        const tags: string[] = [];
        if (r.kind === "boost" && /attack|strike|smite/i.test(r.name + " " + f.text) && attackTags.length) tags.push(...attackTags.filter((t) => t.startsWith("Disadvantage")));
        groups[r.kind].rows.push({
          id,
          type: "feature",
          name: r.name,
          kind: r.kind,
          source: (f.source ?? "").replace(/\s+\d+$/, ""),
          text: r.text,
          note: r.note,
          cost: r.cost ? costText(r.cost) : undefined,
          pool,
          ...g2,
          tags,
          rolls: rollsFor(r.name),
        });
      }
    }

  // ---- weapon attacks (the cantrips are in the spell list)
  const spellNames = new Set(d.spellRows.map((r) => r.name));
  // Extra Attack: two attacks; a fighter's grows to three (11th) and four (20th)
  const extra = d.featureGroups.flatMap((g) => g.items.filter((i) => i.name === "Extra Attack" || i.name === "Invocation: Thirsting Blade"));
  const times = extra.some((f) => f.text.includes("four times")) ? "four times" : extra.some((f) => f.text.includes("three times")) ? "three times" : "twice";
  const weaponAttacks = d.attacks.filter((a) => !spellNames.has(a.name));
  const attackNote = weaponAttacks.length ? (extra.length ? `When you take the Attack action, you attack ${times}.` : "The Attack action: one attack.") : null;
  const attackRows: ActionRow[] = weaponAttacks.map((a) => ({
    id: `a:${a.name}`,
    type: "attack",
    name: a.name,
    kind: "action",
    source: a.notes,
    text: [],
    ok: !blocked,
    why: blocked ?? undefined,
    tags: attackTags,
    attack: a,
  }));
  groups.action.rows.unshift(...attackRows);

  // ---- spells by casting time
  const slotPools = pools.filter((p) => /^slot\d$/.test(p.id)).map((p) => ({ level: Number(p.id.slice(4)), left: availableOf(c, p) }));
  const conc = c.play?.conc;
  const bonusSpells: SpellOption[] = [];
  const listed = new Set<string>(); // a spell the class gives and the player prepared too is one row
  for (const r of d.spellRows) {
    const s = r.spell;
    if (!s || listed.has(r.name)) continue;
    listed.add(r.name);
    const kind = s.time === "1A" ? "action" : s.time === "1BA" ? "bonus" : s.time === "1R" ? "reaction" : null;
    if (!kind) continue;
    let ok = true;
    let why: string | undefined;
    if (blocked) {
      ok = false;
      why = blocked;
    } else if (r.level > 0) {
      const innate = r.note && /^1 \/ (Long|Short) Rest/i.test(r.note) ? poolBy.get(`spell-${slug(r.name)}`) : undefined;
      // Spell Mastery needs no slot; Mystic Arcanum can't use one
      const slot = /^At will/.test(r.note ?? "") || (r.source !== "Mystic Arcanum" && slotPools.some((p) => p.level >= r.level && p.left > 0));
      if (innate ? availableOf(c, innate) < 1 && !slot : !slot) {
        ok = false;
        why = r.source === "Mystic Arcanum" ? "Used: it comes back after a long rest." : `No spell slot of level ${r.level} or higher left.`;
      }
    }
    const tags: string[] = [];
    if (s.concentration && conc && conc !== r.name) tags.push(`Ends concentration on ${conc}`);
    if (s.attack && attackTags.length) tags.push(...attackTags.filter((t) => t.startsWith("Disadvantage")));
    const opt: SpellOption = { row: r, kind, ok, why, tags, attack: d.attacks.find((a) => a.name === r.name) };
    groups[kind].spells.push(opt);
    if (kind === "bonus") bonusSpells.push(opt);
  }
  for (const k of ["action", "bonus", "reaction"] as const) groups[k].spells.sort((a, b) => a.row.level - b.row.level || a.row.name.localeCompare(b.row.name));

  // ---- the book's standard actions
  const standardRow = (id: string): ActionRow | null => {
    const s = STANDARD_ACTIONS.find((x) => x.id === id);
    if (!s) return null;
    const speed = id === "dash" || id === "move";
    const kind = s.kind;
    const stopped = kind !== "free" || id === "interact" ? blocked : null;
    let ok = !stopped;
    let why = stopped ?? undefined;
    const tags: string[] = [];
    if (speed && speedZero) {
      ok = false;
      why = `Your speed is 0 (${speedZero === "exhaustion" ? "exhaustion" : conditionName(speedZero)}).`;
    } else if (speed && ex >= 2) tags.push("Speed halved (exhaustion)");
    if (id === "move" && ids.has("prone")) tags.push("Prone: standing up costs half your speed");
    return { id: `s:${id}`, type: "standard", name: s.name, kind, source: `Player's Handbook, page ${s.page}`, text: s.text, ok, why, tags };
  };
  const twoLight = d.attacks.filter((a) => a.via === "melee" && /\bLight\b/.test(a.notes)).length >= 2;
  const std = (id: string) => standardRow(id);
  for (const id of ["dash", "disengage", "dodge", "help", "hide", "ready", "search", "use-object"]) {
    const r = std(id);
    if (r) groups.action.rows.push(r);
  }
  const opp = std("opportunity");
  if (opp) groups.reaction.rows.unshift(opp);
  const mv = std("move");
  if (mv) groups.free.rows.push(mv);
  const inter = std("interact");
  if (inter) groups.free.rows.push(inter);
  const tw = std("two-weapon");
  if (tw && twoLight) groups.bonus.rows.unshift(tw);
  const tip = STANDARD_ACTIONS.find((x) => x.id === "bonus-spell");
  if (tip && bonusSpells.length) groups.bonus.tip = tip.text.join(" ");

  const always: ActionRow[] = [];
  for (const id of ["grapple", "shove", "improvise"]) {
    const r = std(id);
    if (r) always.push(r);
  }
  if (tw && !twoLight) always.push(tw);

  const order = (a: ActionRow, b: ActionRow) => Number(b.ok) - Number(a.ok) || (a.type === b.type ? a.name.localeCompare(b.name) : 0);
  for (const k of Object.keys(groups) as ActionKind[]) {
    // attacks first, then features (usable ones before used-up ones), then the book's standard actions
    const rank = (r: ActionRow) => (r.type === "attack" ? 0 : r.type === "feature" ? 1 : 2);
    groups[k].rows.sort((a, b) => rank(a) - rank(b) || (rank(a) === 1 ? order(a, b) : 0));
  }

  return { blocked, effects, attackNote, ...groups, always };
}
