// A character's crest at the table reacts to the evening (docs/alive-plan.md, idea 13): a die pops over whoever rolled, a natural 20
// lights up the card, a 1 droops, damage shakes, and someone who just joined wakes up. Styles: styles/crestLife.css.
import { useEffect, useRef, type ReactNode } from "react";
import { play } from "../alive";
import type { TableRoll } from "../rolls";
import { DieIcon } from "./Dice";

/** The hit points last seen for each seat, and who was at each table: a page opened again shows what changed meanwhile. */
const lastHp = new Map<string, number>();
const atTable = new Map<string, Set<string>>();
/** Tables whose first look is over: whoever appears from now on has just sat down. */
const opened = new Set<string>();
/** A roll older than this is no news (the page just opened, or the tab was asleep). */
const FRESH_MS = 20_000;

const glow = (card: Element | null | undefined, rgb: string, ms: number, delay = 0) =>
  play(
    card,
    [{ boxShadow: `inset 0 0 0 0 rgba(${rgb}, 0)` }, { boxShadow: `inset 0 0 44px 3px rgba(${rgb}, 0.45)`, offset: 0.25 }, { boxShadow: `inset 0 0 0 0 rgba(${rgb}, 0)` }],
    ms,
    { delay },
  );

export function Seat({ id, table, roll, hp, children }: { id: string; table: string; /** This character's newest roll. */ roll?: TableRoll; hp?: number; children: ReactNode }) {
  const crest = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const seen = useRef(roll?.id);
  const card = () => crest.current?.closest(".roster-card, .player-table-head, .member-head");

  useEffect(() => {
    if (!roll || roll.id === seen.current) return;
    seen.current = roll.id;
    if (Date.now() - Date.parse(roll.created_at) > FRESH_MS) return;
    const top = roll.flag === "nat20" || roll.flag === "crit";
    const one = roll.flag === "nat1";
    const big = top ? 1.25 : 1;
    const at = (y: number, scale: number, turn: number) => `translate(-50%, ${y}px) scale(${scale}) rotate(${turn}deg)`;
    play(
      bubble.current,
      [
        { opacity: 0, transform: at(38, 0.4, -200) },
        { opacity: 1, transform: at(-7, big * 1.1, 12), offset: 0.2 },
        { opacity: 1, transform: at(0, big, 0), offset: 0.3 },
        { opacity: 1, transform: at(0, big, 0), offset: 0.82 },
        { opacity: 0, transform: at(one ? 16 : -10, 0.9, one ? 24 : 0) },
      ],
      2600,
    );
    if (top) {
      play(crest.current, [{ transform: "none", filter: "brightness(1)" }, { transform: "translateY(-6px) scale(1.07)", filter: "brightness(1.5)", offset: 0.3 }, { transform: "none", filter: "brightness(1)" }], 700, { delay: 380 });
      glow(card(), "212, 166, 74", 1500, 380);
    } else if (one) play(crest.current, [{ transform: "none" }, { transform: "rotate(-6deg) translateY(4px)", offset: 0.35 }, { transform: "rotate(-6deg) translateY(4px)", offset: 0.75 }, { transform: "none" }], 1500, { delay: 400 });
    else play(crest.current, [{ transform: "none" }, { transform: "translateY(-3px)", offset: 0.4 }, { transform: "none" }], 320);
  }, [roll]);

  useEffect(() => {
    if (hp === undefined) return;
    const was = lastHp.get(id);
    lastHp.set(id, hp);
    if (was === undefined || hp >= was) return;
    play(crest.current, ["none", "translateX(-6px) rotate(-2deg)", "translateX(5px) rotate(2deg)", "translateX(-3px)", "none"].map((transform) => ({ transform })), 360);
    glow(card(), "229, 85, 95", 700);
  }, [id, hp]);

  useEffect(() => {
    const here = atTable.get(table);
    if (!here) {
      // the first look at this table: everyone in this same render was already sitting
      const first = new Set([id]);
      atTable.set(table, first);
      window.setTimeout(() => opened.add(table), 1500);
      return;
    }
    if (here.has(id)) return;
    here.add(id);
    if (!opened.has(table)) return;
    const away = { filter: "grayscale(1) brightness(0.45)", transform: "scale(0.94)" };
    play(crest.current, [away, { ...away, offset: 0.25 }, { filter: "grayscale(0) brightness(1.35)", transform: "scale(1.05)", offset: 0.7 }, { filter: "none", transform: "none" }], 1500);
  }, [id, table]);

  return (
    <span className="seat">
      <span ref={crest} className="seat-crest">
        {children}
      </span>
      <span ref={bubble} className={`seat-bubble ${roll?.flag ?? ""}`} aria-hidden="true">
        <DieIcon size={16} />
        <b>{roll?.total}</b>
      </span>
    </span>
  );
}
