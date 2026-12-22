// The class icons of the crest, in parts that can move: on hover the axe swings, the arrow flies, the eye looks around
// (docs/alive-plan.md, idea 9). Each part's class ("ci-swing") has its motion in styles/crestLife.css.

/** Class → colour and icon parts [motion, path]. A part whose motion is note / slash / hit / glint shows only while it moves. */
const ICONS: [RegExp, string, [string, string][]][] = [
  [/barbarian/i, "#e0485e", [["swing", "M14 3l7 7-4 1-4-4z M13 7L3 17l4 4L17 11"]]],
  [/bard/i, "#d98ad0", [["strum", "M9 15a4 4 0 1 0 0 .1 M12 12L20 4 M18 2l4 4"], ["note", "M3 6V1l3 .8 M3 6a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0"]]],
  [/cleric/i, "#ecc46e", [["", "M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10"], ["sun", "M12 1v3 M12 20v3 M1 12h3 M20 12h3"]]],
  [/druid/i, "#6fbf73", [["leaf", "M5 19c0-9 6-14 15-15-1 9-6 15-15 15z M5 19l7-7"]]],
  [/fighter/i, "#e8d3a6", [["cut", "M14 4h6v6L9 21l-6-6z M5 13l6 6"], ["slash", "M3 8C8 2 16 2 22 9"]]],
  [/monk/i, "#5fc4c4", [["punch", "M7 11V6a2 2 0 0 1 4 0v5 M11 9a2 2 0 0 1 4 0v2 M15 10a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7H11a5 5 0 0 1-5-5v-3"], ["hit", "M3 5L1 3 M12 1V-1.5 M21 5l2-2"]]],
  [/paladin/i, "#f0c060", [["shield", "M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"], ["glint", "M8 15L16 7"]]],
  [/ranger/i, "#8fbf6f", [["bow", "M4 20C14 20 20 14 20 4"], ["arrow", "M4 20L20 4 M15 4h5v5"]]],
  [/rogue/i, "#b9a3e8", [["stab", "M14 3l7 7-9 9-4-4z M3 21l5-5"]]],
  [/sorcerer/i, "#e0485e", [["flame", "M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-7z"]]],
  [/warlock/i, "#9a7bd8", [["lid", "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"], ["pupil", "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6"]]],
  [/wizard/i, "#8fb6e3", [["", "M12 5C9 3 5 3 3 4v14c2-1 6-1 9 1 3-2 7-2 9-1V4c-2-1-6-1-9 1z M12 5v14"], ["page", "M12 5c3-2 7-2 9-1v14c-2-1-6-1-9 1z"]]],
  [/artificer/i, "#d4a64a", [["", "M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8"], ["gear", "M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M5 19l2-2"]]],
];
const SPARK: [string, string][] = [["", "M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"]];
const find = (identity: string) => ICONS.find(([re]) => re.test(identity));

/** The class colour of a character (its first class), from the line "Half-Elf · Sorcerer". */
export const classColor = (identity: string): string | undefined => find(identity)?.[1];

export function ClassIcon({ identity, size }: { identity: string; size: number }) {
  return (
    <svg className="class-icon" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {(find(identity)?.[2] ?? SPARK).map(([move, d]) => (
        <path key={d} className={move ? `ci-${move}` : undefined} d={d} />
      ))}
    </svg>
  );
}
