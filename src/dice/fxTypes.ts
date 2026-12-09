// Damage types that have an animation, and which one a roll gets. Kept apart from components/DamageFx.tsx so the
// animation code (GSAP, the shaders) can load on demand while rows and cards already know their type and colours.
import "../damageFx.css";

export const FX_TYPES = [
  "acid",
  "bludgeoning",
  "cold",
  "fire",
  "force",
  "lightning",
  "necrotic",
  "piercing",
  "poison",
  "psychic",
  "radiant",
  "slashing",
  "thunder",
] as const;
export type FxType = (typeof FX_TYPES)[number] | "healing";

/** The animation for a roll's unit ("fire", "lightning or thunder", "hit points back"…), or null. */
export function fxTypeOf(unit: string): FxType | null {
  const u = unit.toLowerCase();
  if (/hit points back|temporary hit points|healing/.test(u)) return "healing";
  for (const t of FX_TYPES) if (new RegExp(`\\b${t}\\b`).test(u)) return t;
  return null;
}

/** How a roll shows its type: "play" runs the animation (a roll that just came in), "rest" shows its held
 *  last picture, "plain" just the coloured banner with the word and number. */
export type FxMode = "play" | "rest" | "plain";
