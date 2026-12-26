// Rolls from a 5e character's sheet (REQUIREMENTS 4.6, "Player rolls"): what a tap on an ability,
// save, skill, initiative or attack throws, with the bonus split into named parts.
import { ABILITY_NAMES, type Ability } from "./data/core";
import type { Attack, Derived } from "./derive";
import { parseDice, type BonusPart, type RollSpec, type Via } from "../../dice/roll";
import { TABLES } from "./data2014/tables";
import type { Spell } from "./data/spells";
import { psiDie } from "./resources";

const D20 = [{ n: 1, sides: 20 }];

/** Parts of a d20 bonus: the ability, proficiency (twice for expertise), then anything left over. */
function checkParts(d: Derived, ability: Ability, total: number, prof: "none" | "half" | "prof" | "expert", items: BonusPart[] = []): BonusPart[] {
  const parts: BonusPart[] = [{ label: d.scoreFrom[ability] ? `${ABILITY_NAMES[ability]} (${d.scoreFrom[ability]})` : ABILITY_NAMES[ability], value: d.mods[ability] }];
  const pb = prof === "half" ? Math.floor(d.pb / 2) : prof === "prof" ? d.pb : prof === "expert" ? d.pb * 2 : 0;
  if (pb) parts.push({ label: prof === "expert" ? "Proficiency × 2 (expertise)" : prof === "half" ? "Half proficiency (Jack of All Trades)" : "Proficiency", value: pb });
  parts.push(...items);
  const rest = total - parts.reduce((s, p) => s + p.value, 0);
  if (rest) parts.push({ label: "Other bonuses", value: rest });
  return parts;
}

/** The level of one class (multiclassing: each class has its own; 0 = not taken). */
const levelIn = (d: Derived, id: string) => d.classes.find((k) => k.id === id)?.level ?? 0;
/** A class's level when it has the given subclass active (0 otherwise). */
const subLevel = (d: Derived, sub: string) => d.classes.find((k) => k.subclassActive && k.subclass?.id === sub)?.level ?? 0;
/** Bard's Jack of All Trades (2nd). */
const hasJack = (d: Derived) => levelIn(d, "bard") >= 2;

/** Champion's Remarkable Athlete (7th): half PB rounded up on STR, DEX and CON checks without proficiency (PHB p72). */
const athleteBonus = (d: Derived, a: Ability) => (subLevel(d, "champion") >= 7 && (a === "STR" || a === "DEX" || a === "CON") ? Math.ceil(d.pb / 2) : 0);
const athletePart = (d: Derived, a: Ability): BonusPart[] => {
  const n = athleteBonus(d, a);
  const jack = hasJack(d) ? Math.floor(d.pb / 2) : 0;
  return n > jack ? [{ label: "Half proficiency, rounded up (Remarkable Athlete)", value: n }] : [];
};

export const abilityCheck = (d: Derived, a: Ability): RollSpec => {
  const athlete = athletePart(d, a);
  const jack = !athlete.length && hasJack(d);
  const items = [...athlete, ...d.itemParts.check];
  const bonus = d.mods[a] + (jack ? Math.floor(d.pb / 2) : 0) + items.reduce((s, p) => s + p.value, 0);
  return { label: `${ABILITY_NAMES[a]} check`, kind: "check", groups: D20, parts: checkParts(d, a, bonus, jack ? "half" : "none", items), tone: "player" };
};

/** Paladin's Aura of Protection (6th): + CHA modifier (min +1) on saves (PHB p85). */
const auraParts = (d: Derived): BonusPart[] => (levelIn(d, "paladin") >= 6 && d.edition === "2014" ? [{ label: "Aura of Protection", value: Math.max(1, d.mods.CHA) }] : []);

export const savingThrow = (d: Derived, s: Derived["saves"][number]): RollSpec => ({
  label: `${ABILITY_NAMES[s.ability]} saving throw`,
  kind: "save",
  groups: D20,
  parts: checkParts(d, s.ability, s.bonus, s.proficient ? "prof" : "none", [...auraParts(d), ...d.itemParts.save]),
  tone: "player",
});

export const skillCheck = (d: Derived, s: Derived["skills"][number]): RollSpec => {
  const athlete = s.proficient ? [] : athletePart(d, s.ability);
  const jack = !s.proficient && !athlete.length && hasJack(d);
  return {
    label: `${s.name} (${ABILITY_NAMES[s.ability]})`,
    kind: "check",
    groups: D20,
    parts: checkParts(d, s.ability, s.bonus, s.expert ? "expert" : s.proficient ? "prof" : jack ? "half" : "none", [...athlete, ...d.itemParts.check]),
    tone: "player",
  };
};

export const initiativeRoll = (d: Derived): RollSpec => ({ label: "Initiative", kind: "check", groups: D20, parts: checkParts(d, "DEX", d.initiative, "none", [...athletePart(d, "DEX"), ...d.itemParts.check]), tone: "player" });

/** A Champion's Improved Critical: 19 or 20, from 15th level (Superior Critical) 18 to 20. */
export const critOn = (d: Derived) => (subLevel(d, "champion") >= 15 ? 18 : subLevel(d, "champion") >= 3 ? 19 : 20);

const numberOf = (s: string) => {
  const m = /^\s*([+−-])\s*(\d+)\s*$/.exec(s);
  return m ? (m[1] === "+" ? 1 : -1) * Number(m[2]) : null;
};

export interface AttackRolls {
  hit?: RollSpec;
  hitText?: string;
  damage?: RollSpec;
  damageText?: string;
  /** Versatile: the two-handed damage. */
  alt?: RollSpec;
  altText?: string;
  fire?: boolean;
  /** Extra damage from the weapon's magic, each its own chip ("+2d6 fire while lit"). */
  extras?: { spec: RollSpec; text: string; fire: boolean }[];
}

/** "1d8+3 Slashing" → dice "1d8+3", type "Slashing". */
const splitDamage = (s: string) => {
  const m = /^(\S+)\s*(.*)$/.exec(s.trim());
  return m ? { dice: m[1], type: m[2] } : null;
};

export function attackRolls(d: Derived, a: Attack): AttackRolls {
  const out: AttackRolls = {};
  const hit = numberOf(a.bonus);
  if (hit != null) {
    out.hit = { label: `${a.name} · attack`, kind: "attack", groups: D20, parts: a.parts ?? [{ label: "Attack bonus", value: hit }], critOn: critOn(d), tone: "player" };
    out.hitText = a.bonus;
  }
  const dmg = splitDamage(a.damage);
  const p = dmg && parseDice(dmg.dice);
  if (dmg && p) {
    const type = dmg.type.toLowerCase();
    out.fire = type === "fire";
    // A save cantrip (Sacred Flame) deals its damage on a failed save; no "half" for cantrips.
    const spec = (dice: typeof p, label: string): RollSpec => ({
      label,
      kind: "damage",
      groups: dice.groups.map((g) => ({ ...g, tone: out.fire ? "fire" : undefined })),
      ...(a.dmgParts ? { parts: a.dmgParts } : { bonus: dice.bonus }),
      unit: type,
      via: a.via,
      tone: "player",
    });
    out.damage = spec(p, `${a.name} · damage`);
    out.damageText = `${dmg.dice.replace(/([+-])/g, " $1 ")} ${type}`.replace(/\s+/g, " ").trim();
    const v = /Versatile \((\d+d\d+)\)/.exec(a.notes);
    const two = v && parseDice(`${v[1]}${p.bonus ? (p.bonus > 0 ? `+${p.bonus}` : p.bonus) : ""}`);
    if (v && two) {
      out.alt = spec(two, `${a.name} · damage (two hands)`);
      out.altText = `${v[1]}${p.bonus ? (p.bonus > 0 ? ` + ${p.bonus}` : ` − ${-p.bonus}`) : ""} two hands`;
    }
  }
  out.extras = (a.extra ?? []).flatMap((x) => {
    const p2 = parseDice(x.dice);
    if (!p2) return [];
    const fire = x.type === "fire";
    return [
      {
        spec: { label: `${a.name} · extra ${x.type}`, kind: "damage" as const, groups: p2.groups.map((g) => ({ ...g, tone: fire ? ("fire" as const) : undefined })), bonus: p2.bonus, unit: x.type, via: a.via, tone: "player" as const },
        text: `+ ${x.dice} ${x.type}${x.when ? ` ${x.when}` : ""}`,
        fire,
      },
    ];
  });
  return out;
}

export interface ClassRoll {
  name: string;
  /** When and how ("Bonus action · once per short or long rest"). */
  note: string;
  text: string;
  spec: RollSpec;
}

const heal = (label: string, dice: number, sides: number, parts: BonusPart[]): RollSpec => ({ label, kind: "heal", groups: [{ n: dice, sides }], parts, unit: "hit points back", tone: "player" });
const dmg = (label: string, dice: number, sides: number, unit: string, parts: BonusPart[] = []): RollSpec => ({ label, kind: "damage", groups: [{ n: dice, sides }], parts, unit, tone: "player" });
const withParts = (dice: string, parts: BonusPart[]) => `${dice}${parts.map((p) => (p.value >= 0 ? ` + ${p.value}` : ` − ${-p.value}`)).join("")}`;

const free = (label: string, sides: number, n = 1): RollSpec => ({ label, kind: "free", groups: [{ n, sides }], tone: "player" });

/** Divine Strike damage type per domain (8th level; PHB, XGE, TCE). */
const DIVINE_STRIKE: Record<string, string> = { life: "radiant", nature: "cold, fire or lightning", tempest: "thunder", trickery: "poison", war: "weapon's type", forge: "fire", order: "psychic", twilight: "radiant" };

/** Dice from class features (2014): Hit Dice, Second Wind, Sneak Attack, Divine Smite, Divine Strike… */
export function classRolls(d: Derived): ClassRoll[] {
  const out: ClassRoll[] = [];
  const has = (name: string) => d.featureGroups.some((g) => g.items.some((i) => i.name === name));
  const con: BonusPart[] = [{ label: "Constitution", value: d.mods.CON }];
  // Multiclassing: one Hit Die roll per die size
  for (const { die: hd } of d.hitDiceBySize)
    out.push({ name: d.hitDiceBySize.length > 1 ? `Hit Die (d${hd})` : "Hit Die", note: `Short rest: spend one of your ${d.hitDice} to heal`, text: withParts(`1d${hd}`, con), spec: heal("Hit Die", 1, hd, con) });
  // each class's dice at its own class level
  for (const k of d.classes) classRollsOf(d, k.id, k.level, k.subclassActive ? k.subclass?.id : undefined, has, out);
  return out;
}

function classRollsOf(d: Derived, id: string, L: number, sub: string | undefined, has: (name: string) => boolean, out: ClassRoll[]) {
  if (id === "fighter") {
    const p = [{ label: "Fighter level", value: L }];
    out.push({ name: "Second Wind", note: "Bonus action · once per short or long rest", text: withParts("1d10", p), spec: heal("Second Wind", 1, 10, p) });
    if (sub === "battleMaster") {
      const BM = TABLES.fighter.battleMaster;
      out.push({ name: "Superiority Die", note: `Spent on a maneuver (${BM.dice[L] ?? 4} per short rest)`, text: `1d${BM.die[L] ?? 8}`, spec: free("Superiority Die", BM.die[L] ?? 8) });
    }
    if (sub === "cavalier" && L >= 7) out.push({ name: "Warding Maneuver", note: "Reaction: added to the AC of the creature being hit", text: "1d8", spec: free("Warding Maneuver", 8) });
  }
  if (id === "rogue") {
    const n = Math.ceil(L / 2);
    out.push({ name: "Sneak Attack", note: "Once per turn: with advantage, or an ally next to the target", text: `${n}d6`, spec: dmg("Sneak Attack", n, 6, "extra damage") });
  }
  if (id === "bard") {
    const die = L >= 15 ? 12 : L >= 10 ? 10 : L >= 5 ? 8 : 6;
    out.push({ name: "Bardic Inspiration", note: `Bonus action: a creature adds it to one roll (${Math.max(1, d.mods.CHA)} per ${L >= 5 ? "short" : "long"} rest)`, text: `1d${die}`, spec: { label: "Bardic Inspiration", kind: "free", groups: [{ n: 1, sides: die }], tone: "player" } });
  }
  if (id === "paladin" && L >= 2)
    d.slots.forEach((n, i) => {
      if (!n) return;
      const dice = Math.min(5, 2 + i);
      out.push({ name: `Divine Smite (level ${i + 1} slot)`, note: "On a melee weapon hit; +1d8 against undead and fiends", text: `${dice}d8 radiant`, spec: { ...dmg(`Divine Smite (level ${i + 1})`, dice, 8, "radiant"), via: "melee" } });
    });
  if (id === "paladin" && L >= 11) out.push({ name: "Improved Divine Smite", note: "Every melee weapon hit", text: "1d8 radiant", spec: { ...dmg("Improved Divine Smite", 1, 8, "radiant"), via: "melee" } });
  if (id === "paladin" && sub === "redemption" && L >= 15) {
    const p = [{ label: "Half your paladin level", value: Math.floor(L / 2) }];
    out.push({ name: "Protective Spirit", note: "End of your turn in a fight, below half your hit points", text: withParts("1d6", p), spec: heal("Protective Spirit", 1, 6, p) });
  }
  if (id === "paladin" && sub === "watchers" && L >= 15) {
    const p = [{ label: "Charisma", value: d.mods.CHA }];
    out.push({ name: "Vigilant Rebuke", note: "Reaction: against the creature that forced a save", text: withParts("2d8", p) + " force", spec: dmg("Vigilant Rebuke", 2, 8, "force", p) });
  }
  if (id === "monk" && sub === "openHand" && L >= 17) out.push({ name: "Quivering Palm", note: "Action, 3 ki: when the target succeeds on its CON save", text: "10d10 necrotic", spec: dmg("Quivering Palm", 10, 10, "necrotic") });
  if (id === "monk" && sub === "sunSoul" && L >= 11) out.push({ name: "Searing Sunburst", note: "Action: a 20-ft-radius burst, CON save; +2d6 per ki, up to 3", text: "2d6 radiant", spec: { ...dmg("Searing Sunburst", 2, 6, "radiant"), via: "area" } });
  if (id === "monk" && sub === "mercy" && L >= 17) {
    const p = [{ label: "Wisdom", value: d.mods.WIS }];
    out.push({ name: "Hand of Ultimate Mercy", note: "Action, 5 ki: a creature back from the dead", text: withParts("4d10", p), spec: heal("Hand of Ultimate Mercy", 4, 10, p) });
  }
  if (id === "monk" && sub === "astralSelf" && L >= 11) {
    const p = [{ label: "Wisdom", value: d.mods.WIS }];
    out.push({ name: "Body of the Astral Self", note: "Reaction: energy damage taken goes down by this", text: withParts("1d10", p), spec: { ...free("Body of the Astral Self", 10), parts: p } });
  }
  if (id === "monk" && L >= 3) {
    const p = [{ label: "Dexterity", value: d.mods.DEX }, { label: "Monk level", value: L }];
    out.push({ name: "Deflect Missiles", note: "Reaction: lower a ranged weapon hit's damage by this", text: withParts("1d10", p), spec: { label: "Deflect Missiles", kind: "free", groups: [{ n: 1, sides: 10 }], parts: p, tone: "player" } });
  }
  if (id === "ranger") {
    if (sub === "hunter") out.push({ name: "Colossus Slayer", note: "Once per turn, against a creature below its hit point maximum", text: "1d8", spec: dmg("Colossus Slayer", 1, 8, "extra damage") });
  }
  if (id === "cleric") {
    if (sub === "tempest") out.push({ name: "Wrath of the Storm", note: "Reaction when hit within 5 ft (DEX save for half)", text: "2d8 lightning or thunder", spec: { ...dmg("Wrath of the Storm", 2, 8, "lightning or thunder"), half: true, via: "area" } });
    if (sub === "light" && L >= 2) {
      const p = [{ label: "Cleric level", value: L }];
      out.push({ name: "Radiance of the Dawn", note: "Channel Divinity: foes within 30 ft (CON save for half)", text: withParts("2d10", p) + " radiant", spec: { ...dmg("Radiance of the Dawn", 2, 10, "radiant", p), half: true, via: "area" } });
    }
    if (sub === "peace" && L >= 2) {
      const p = [{ label: "Wisdom", value: d.mods.WIS }];
      out.push({ name: "Balm of Peace", note: "Channel Divinity: each creature you pass", text: withParts("2d6", p), spec: heal("Balm of Peace", 2, 6, p) });
    }
  }
  if (id === "cleric" && L >= 8 && sub && DIVINE_STRIKE[sub] && has("Divine Strike"))
    out.push({ name: "Divine Strike", note: "Once per turn, on a weapon hit", text: `${L >= 14 ? 2 : 1}d8 ${DIVINE_STRIKE[sub]}`, spec: { ...dmg("Divine Strike", L >= 14 ? 2 : 1, 8, DIVINE_STRIKE[sub]), via: "melee" } });
  if (id === "cleric" && has("Blessed Strikes")) out.push({ name: "Blessed Strikes", note: "Once per turn, a cantrip or weapon attack (instead of the domain's 8th-level feature)", text: "1d8 radiant", spec: dmg("Blessed Strikes", 1, 8, "radiant") });
  if (id === "ranger" && has("Favored Foe")) {
    const sides = L >= 14 ? 8 : L >= 6 ? 6 : 4;
    out.push({ name: "Favored Foe", note: "First hit each turn on the marked creature", text: `1d${sides}`, spec: dmg("Favored Foe", 1, sides, "extra damage") });
  }
  if (id === "ranger" && sub === "gloomStalker" && L >= 3) out.push({ name: "Dread Ambusher", note: "The extra attack on your first turn of a fight", text: "1d8", spec: dmg("Dread Ambusher", 1, 8, "extra damage") });
  if ((id === "fighter" && sub === "psiWarrior") || (id === "rogue" && sub === "soulknife")) {
    const die = psiDie(L);
    out.push({ name: "Psionic Energy Die", note: `${2 * d.pb} per long rest`, text: `1d${die}`, spec: free("Psionic Energy Die", die) });
  }
  if (id === "monk" && sub === "kensei" && L >= 6) {
    const die = TABLES.monk.martialArts[L] ?? 6;
    out.push({ name: "Deft Strike", note: "1 ki, once per turn on a kensei weapon hit", text: `1d${die}`, spec: dmg("Deft Strike", 1, die, "extra damage") });
  }
  if (id === "druid" && sub === "wildfire" && L >= 6) out.push({ name: "Enhanced Bond", note: "Added to one damage or healing roll of a fire or healing spell", text: "1d8", spec: free("Enhanced Bond", 8) });
  if (id === "druid" && sub === "wildfire" && L >= 10) {
    const p = [{ label: "Wisdom", value: d.mods.WIS }];
    out.push({ name: "Cauterizing Flames (damage)", note: "Reaction: a creature enters the flame", text: withParts("2d10", p) + " fire", spec: dmg("Cauterizing Flames", 2, 10, "fire", p) });
    out.push({ name: "Cauterizing Flames (healing)", note: "Reaction: a creature enters the flame", text: withParts("2d10", p), spec: heal("Cauterizing Flames", 2, 10, p) });
  }
  if (id === "druid" && sub === "stars" && L >= 6) out.push({ name: "Cosmic Omen", note: "Reaction: added (weal) or taken away (woe)", text: "1d6", spec: free("Cosmic Omen", 6) });
  if (id === "warlock" && sub === "fiend" && L >= 6) out.push({ name: "Dark One's Own Luck", note: "Added to a check or save (once per short rest)", text: "1d10", spec: free("Dark One's Own Luck", 10) });
  if (id === "warlock" && sub === "hexblade" && L >= 10) out.push({ name: "Armor of Hexes", note: "4 or higher: the attack misses", text: "1d6", spec: free("Armor of Hexes", 6) });
  if (id === "warlock" && sub === "fathomless") {
    const n = L >= 10 ? 2 : 1;
    out.push({ name: "Tentacle of the Deeps", note: "Bonus action: melee spell attack; speed −10 ft", text: `${n}d8 cold`, spec: { ...dmg("Tentacle of the Deeps", n, 8, "cold"), via: "melee" } });
    if (L >= 6) out.push({ name: "Guardian Coil", note: "Reaction: damage taken goes down by this", text: `${n}d8`, spec: free("Guardian Coil", 8, n) });
  }
  if (id === "warlock" && sub === "fiend" && L >= 14) out.push({ name: "Hurl through Hell", note: "On a hit, once per long rest (not against fiends)", text: "10d10 psychic", spec: dmg("Hurl through Hell", 10, 10, "psychic") });
  if (id === "warlock" && sub === "celestial" && L >= 14) {
    const p = [{ label: "Charisma", value: d.mods.CHA }];
    out.push({ name: "Searing Vengeance", note: "Each creature you choose within 30 ft", text: withParts("2d8", p) + " radiant", spec: { ...dmg("Searing Vengeance", 2, 8, "radiant", p), via: "area" } });
  }
  if (id === "sorcerer" && sub === "aberrant" && L >= 18) out.push({ name: "Warping Implosion", note: "Action: creatures within 30 ft of the space you left (STR save for half)", text: "3d10 force", spec: { ...dmg("Warping Implosion", 3, 10, "force"), half: true, via: "area" } });
  if (id === "sorcerer" && sub === "wild" && L >= 6) out.push({ name: "Bend Luck", note: "Reaction, 2 sorcery points: added or taken away", text: "1d4", spec: free("Bend Luck", 4) });
  if (id === "artificer" && sub === "battleSmith" && L >= 9) {
    const n = L >= 15 ? 4 : 2;
    out.push({ name: "Arcane Jolt (damage)", note: "Once per turn on a hit by your magic weapon or steel defender", text: `${n}d6 force`, spec: dmg("Arcane Jolt", n, 6, "force") });
    out.push({ name: "Arcane Jolt (healing)", note: "A creature within 30 ft of the target", text: `${n}d6`, spec: heal("Arcane Jolt", n, 6, []) });
  }
  if (id === "artificer" && sub === "artillerist" && L >= 9) out.push({ name: "Explosive Cannon (detonate)", note: "Action: everything within 20 ft of the cannon (DEX save for half)", text: "3d8 force", spec: { ...dmg("Explosive Cannon", 3, 8, "force"), half: true, via: "area" } });
  if (id === "artificer" && sub === "alchemist" && L >= 9) {
    const p = [{ label: "Intelligence", value: d.mods.INT }];
    out.push({ name: "Restorative Reagents", note: "Temporary hit points from your elixir", text: withParts("2d6", p), spec: { ...heal("Restorative Reagents", 2, 6, p), unit: "temporary hit points" } });
  }
  if (id === "sorcerer" && sub === "wild") out.push({ name: "Wild Magic Surge", note: "After a 1st-level or higher sorcerer spell, if the DM asks", text: "d20 (a 1 surges)", spec: { label: "Wild Magic Surge check", kind: "free", groups: [{ n: 1, sides: 20 }], tone: "player" } });
}

// ---------- Spells (user, 2026-11-22: "roll dice on my spells from my character page") ----------

/** A spell attack: d20 + the casting ability + proficiency (+ items like a Wand of the War Mage). */
export const spellAttackRoll = (d: Derived, name: string, total: number, ability: Ability): RollSpec => ({
  label: name ? `${name} · spell attack` : "Spell attack",
  kind: "attack",
  groups: D20,
  parts: checkParts(d, ability, total, "prof"),
  tone: "player",
});

/** How a spell deals its damage: its attack (melee / ranged), else a saving throw or area. */
export const spellVia = (s: { attack?: "melee" | "ranged"; save?: string }): Via => s.attack ?? "area";

const DAMAGE_TYPES = ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder"];

/** A feature's bonus to a spell's damage; `type` = only damage of that type. */
export interface SpellAdd {
  part: BonusPart;
  type?: string;
}

/** Feature bonuses to one spell's damage (2014): Potent Spellcasting (cleric cantrips), Elemental Affinity
 * (spells of the dragon ancestry's type), Empowered Evocation (wizard evocation spells); worded as in the PHB. */
export function spellDamageAdds(d: Derived, s: Spell, ability: Ability): SpellAdd[] {
  const has = (name: string) => d.featureGroups.some((g) => g.items.some((i) => i.name === name));
  const onList = (cls: string) => (s.lists ?? []).some((l) => l.split("@")[0] === cls);
  // cast with that class's own ability (multiclassing: each class has its own)
  const ownTo = (id: string) => ability === d.classes.find((k) => k.id === id)?.casting.castAbility;
  const out: SpellAdd[] = [];
  if (levelIn(d, "cleric") && s.level === 0 && ownTo("cleric") && onList("cleric") && has("Potent Spellcasting")) out.push({ part: { label: "Wisdom (Potent Spellcasting)", value: d.mods.WIS } });
  const ancestry = /\(([A-Za-z]+)\)/.exec(d.subOption?.name ?? "")?.[1]?.toLowerCase();
  if (ancestry && has("Elemental Affinity")) out.push({ part: { label: "Charisma (Elemental Affinity)", value: d.mods.CHA }, type: ancestry });
  if (levelIn(d, "wizard") && s.school === "Evocation" && ownTo("wizard") && onList("wizard") && has("Empowered Evocation")) out.push({ part: { label: "Intelligence (Empowered Evocation)", value: d.mods.INT } });
  return out;
}

/** A piece of a spell's damage text: plain, or dice that roll. */
export interface SpellDiceBit {
  text: string;
  spec?: RollSpec;
  fire?: boolean;
}

/**
 * Spell damage or healing text → pieces with rolls: "3d8 (chosen type)", "1d4 + mod healing"
 * ("mod" becomes the casting modifier), "2d4+4 Temp HP", "1d10 Piercing + 2d6 Cold" (two rolls).
 */
export function spellDiceBits(text: string, o: { label: string; mod: number; half?: boolean; via?: Via; adds?: SpellAdd[] }): SpellDiceBit[] {
  let pending = [...(o.adds ?? [])];
  const t = text.replace(/\+\s*mod\b/gi, o.mod < 0 ? `− ${Math.abs(o.mod)}` : `+ ${o.mod}`);
  const out: SpellDiceBit[] = [];
  let at = 0;
  for (const m of t.matchAll(/\d+d\d+(?:\s*[+−-]\s*\d+(?![\dd]))?/g)) {
    const p = parseDice(m[0]);
    if (!p) continue;
    const i = m.index ?? 0;
    if (i > at) out.push({ text: t.slice(at, i) });
    const after = t.slice(i + m[0].length);
    const word = (/^\)?\s*([A-Za-z]+(?: HP)?)/.exec(after)?.[1] ?? "").toLowerCase();
    const heal = word === "healing";
    const temp = word === "temp hp";
    const type = DAMAGE_TYPES.includes(word) ? word : "";
    const fire = type === "fire";
    // feature bonuses go on the first damage roll of a named type (not "increases by 1d10 when…")
    const mine = type ? pending.filter((a) => !a.type || a.type === type) : [];
    pending = pending.filter((a) => !mine.includes(a));
    const parts: BonusPart[] | undefined = mine.length ? [...(p.bonus ? [{ label: "Bonus", value: p.bonus }] : []), ...mine.map((a) => a.part)] : undefined;
    out.push({
      text: parts ? withParts(m[0], mine.map((a) => a.part)) : m[0],
      fire,
      spec: {
        label: `${o.label} · ${heal ? "healing" : temp ? "temporary hit points" : "damage"}`,
        kind: heal || temp ? "heal" : "damage",
        groups: p.groups.map((g) => ({ ...g, tone: fire ? ("fire" as const) : undefined })),
        bonus: parts ? undefined : p.bonus,
        parts,
        unit: heal ? "hit points back" : temp ? "temporary hit points" : type || "damage",
        half: !!o.half && !heal && !temp,
        via: heal || temp ? undefined : o.via,
        tone: "player",
      },
    });
    at = i + m[0].length;
  }
  if (at < t.length) out.push({ text: t.slice(at) });
  return out;
}
