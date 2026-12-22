// Maps in sessions: the DM puts an encounter's monsters on the map (docs/maps-in-sessions.md task 9). One token per
// monster ("Goblin 1", "Goblin 2"), sized from its stat block (Player's Handbook p. 191 sizes) with its picture when
// there is one. A fight already set up in the combat tracker gives its own fighters (linked by id, so the board shows
// whose turn it is and who's down); otherwise tokens are linked by name when the fight starts (board.ts syncFight).
import { useState } from "react";
import { addTokens, freeSquares, type SessionMap, type Token } from "../board";
import { skipped } from "../combat";
import type { Encounter } from "../encounters";
import { getMonster } from "../lookup";
import { artUrl, darkSightOf } from "../monsters";

type Foe = { fighter: string | null; name: string; slug?: string; kind: "monster" | "other" };

/** The monsters an encounter brings to the map: its fight's fighters if it has one, else each monster by its count. */
export function foesOf(e: Encounter): Foe[] {
  if (e.combat)
    // not the ones out of the fight or at 0 HP (Chrome QA 2026-12-10: dead monsters were placed)
    return e.combat.fighters.filter((f) => f.kind !== "player" && !skipped(f)).map((f) => ({ fighter: f.id, name: f.name, slug: f.group, kind: f.kind === "other" ? "other" : "monster" }));
  return e.monsters.flatMap((m) => Array.from({ length: m.count }, (_, i) => ({ fighter: null, name: m.count > 1 ? `${m.name} ${i + 1}` : m.name, slug: m.slug, kind: "monster" as const })));
}

/** Foes not on this map yet (the same fighter, or the same name). */
export const missingFoes = (e: Encounter, onMap: Token[]) =>
  foesOf(e).filter((f) => !onMap.some((t) => t.kind !== "player" && ((f.fighter && t.fighter === f.fighter) || t.name === f.name)));

/** `extras`: the board has the light / darkvision columns (migration 20261210_board_extras.sql). */
export async function placeFoes(sessionId: string, map: SessionMap, onMap: Token[], foes: Foe[], hidden: boolean, extras = false): Promise<void> {
  const slugs = [...new Set(foes.map((f) => f.slug).filter((s): s is string => !!s))];
  const sizes = new Map<string, string>();
  const sights = new Map<string, number>();
  await Promise.all(
    slugs.map((s) =>
      getMonster(s).then(
        (m) => {
          sizes.set(s, m.size);
          sights.set(s, darkSightOf(m.senses));
        },
        () => {},
      ),
    ),
  );
  const spots = freeSquares(map.w, map.h, onMap, foes.length, { x: Math.floor(map.w / 2), y: Math.floor(map.h / 2) });
  await addTokens(
    foes.slice(0, spots.length).map((f, i) => ({
      session_id: sessionId,
      map_id: map.id,
      kind: f.kind,
      member_id: null,
      fighter: f.fighter,
      name: f.name.slice(0, 80),
      picture: (f.slug && artUrl(f.slug)) || null,
      size: (f.slug && sizes.get(f.slug)) || "Medium",
      x: spots[i].x,
      y: spots[i].y,
      hidden,
      // darkvision from the stat block (Chrome QA 2026-12-10: goblins showed "No darkvision")
      ...(extras && f.slug && sights.get(f.slug) ? { sight: sights.get(f.slug) } : {}),
    })),
  );
}

export function MonstersPanel({
  encounters,
  onMap,
  busy,
  onPlace,
  onClose,
}: {
  encounters: Encounter[] | null;
  onMap: Token[];
  busy: boolean;
  onPlace: (e: Encounter, hidden: boolean) => void;
  onClose: () => void;
}) {
  const [hidden, setHidden] = useState(true);
  return (
    <div className="area-panel monsters-panel" role="group" aria-label="Monsters from encounters">
      <strong>Monsters from your encounters</strong>
      <label className="check" title="They show for players when you pick one and choose Show to players">
        <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} /> Hidden from players at first
      </label>
      <button type="button" className="btn mini" onClick={onClose}>
        Close
      </button>
      {encounters === null ? (
        <p className="hint muted">Loading…</p>
      ) : encounters.length === 0 ? (
        <p className="hint muted">No encounters yet. Make one on the Encounters tab.</p>
      ) : (
        <ul className="monsters-list">
          {encounters.map((e) => {
            const all = foesOf(e), left = missingFoes(e, onMap);
            return (
              <li key={e.id}>
                <span className="monsters-name">
                  {e.name}
                  {e.combat?.started && <span className="pill">Fight on</span>}
                </span>
                <span className="muted">{all.length ? all.map((f) => f.name).join(", ") : e.combat?.fighters.some((f) => f.kind !== "player") ? "All down or gone" : "No monsters"}</span>
                <button type="button" className="btn mini" disabled={busy || !left.length} onClick={() => onPlace(e, hidden)}>
                  {!all.length ? "Put on the map" : left.length ? `Put ${left.length === all.length ? "them" : `${left.length} more`} on the map` : "On the map"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
