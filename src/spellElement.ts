// Which element a spell belongs to, from the damage it does ("8d6 fire"). Spells without one of these have no hover effect.
export type Element5e = "fire" | "cold" | "bolt" | "necro" | "holy" | "poison";

const OF: [RegExp, Element5e][] = [
  [/\bfire\b/i, "fire"],
  [/\bcold\b/i, "cold"],
  [/\b(lightning|thunder)\b/i, "bolt"],
  [/\bnecrotic\b/i, "necro"],
  [/\b(radiant|healing)\b/i, "holy"],
  [/\b(poison|acid)\b/i, "poison"],
];

export const elementOf = (damage: string | undefined): Element5e | null => (damage ? (OF.find(([re]) => re.test(damage))?.[1] ?? null) : null);
