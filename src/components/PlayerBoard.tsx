// Maps in sessions: the players' board on their session page. They see the map the DM shows (and any others shown
// beside it), live; move their own token; mark their own areas (a spell's template); draw lines. Areas and drawings
// need migration 20261210_board_extras.sql: without it those buttons stay away.
import { useState } from "react";
import { useEscape } from "./useEscape";
import { addArea, boardError, moveMyToken, removeArea, updateArea, type Area, type Token } from "../board";
import { addDrawing, clearDrawings, tidyLine } from "../boardDrawings";
import type { AreaGeom } from "../grid";
import type { Membership } from "../sessions";
import { AreaEditor, NEW_AREA, NewAreaPanel, type AreaSettings } from "./AreaPanel";
import { Board } from "./Board";
import { PenPanel } from "./PenPanel";
import { useBoard, usePicture } from "./useBoard";

export function PlayerBoard({ sessionId, userId, membership }: { sessionId: string; userId: string; membership: Membership }) {
  const { state, setState, error, reload, sliding, live } = useBoard(sessionId, userId, false);
  const [sel, setSel] = useState<string | null>(null);
  const [drawing, setDrawing] = useState<AreaSettings | null>(null);
  const [lastArea, setLastArea] = useState<AreaSettings>(NEW_AREA);
  const [pickedArea, setPickedArea] = useState<string | null>(null);
  const [pen, setPen] = useState<string | null>(null);
  const [lastPen, setLastPen] = useState("blue");
  const [err, setErr] = useState("");
  useEscape(() => (setDrawing(null), setPickedArea(null), setPen(null)));
  const board = state && state !== "missing" ? state : null;
  // the map on the board first, then any the DM shows beside it
  const main = board?.shown ? board.maps.find((m) => m.id === board.shown) ?? null : null;
  const maps = main ? [main, ...board!.maps.filter((m) => m.shown && m.id !== main.id)] : [];
  const shown = maps.find((m) => m.id === sel) ?? main;
  const url = usePicture(shown?.picture);
  if (!shown) return null;

  const act = async (f: () => Promise<unknown>) => {
    setErr("");
    try {
      await f();
      await reload();
    } catch (e) {
      setErr(boardError(e));
    }
  };
  const move = async (t: Token, x: number, y: number) => {
    await moveMyToken(t.id, x, y);
    setState((st) => (st && st !== "missing" ? { ...st, tokens: st.tokens.map((o) => (o.id === t.id ? { ...o, x, y } : o)) } : st));
  };
  const extras = "lighting" in shown;
  const mine = (a: Area) => !!a.created_by && a.created_by === userId;
  const areaPicked = board!.areas?.find((a) => a.id === pickedArea && mine(a)) ?? null;
  const drawn = (geom: AreaGeom) => {
    const s = drawing;
    if (!s) return;
    setDrawing(null);
    void act(async () => {
      const a = await addArea({ session_id: sessionId, map_id: shown.id, geom, color: s.color, label: s.label.trim(), difficult: s.difficult, hidden: false });
      setState((st) => (st && st !== "missing" && st.areas ? { ...st, areas: [...st.areas.filter((o) => o.id !== a.id), a] } : st));
      setPickedArea(a.id);
    });
  };
  const moveArea = async (a: Area, geom: AreaGeom) => {
    await updateArea(a.id, { geom });
    setState((st) => (st && st !== "missing" && st.areas ? { ...st, areas: st.areas.map((o) => (o.id === a.id ? { ...o, geom } : o)) } : st));
  };

  return (
    <section className="player-board stack" aria-label="The map">
      <h2 className="side-label">{shown.name}</h2>
      {maps.length > 1 && (
        <span className="seg" role="group" aria-label="Maps shown">
          {maps.map((m) => (
            <button key={m.id} type="button" className={`btn mini${m.id === shown.id ? " on" : ""}`} aria-pressed={m.id === shown.id} onClick={() => (setSel(m.id), setPickedArea(null), setDrawing(null))}>
              {m.name}
            </button>
          ))}
        </span>
      )}
      {(error || err) && (
        <p className="err" role="alert">
          {err || error}
        </p>
      )}
      {url ? (
        <Board
          key={shown.id}
          panel={
            <>
          {drawing && <NewAreaPanel s={drawing} player onChange={(s) => (setDrawing(s), setLastArea(s))} onCancel={() => setDrawing(null)} />}
          {!drawing && areaPicked && (
            <AreaEditor
              area={areaPicked}
              player
              onChange={(p) => act(() => updateArea(areaPicked.id, p))}
              onRemove={() => act(async () => (await removeArea(areaPicked.id), setPickedArea(null)))}
            />
          )}
          {pen && (
            <PenPanel
              color={pen}
              onColor={(c) => (setPen(c), setLastPen(c))}
              onClear={() => act(() => clearDrawings(shown.id, userId))}
              onDone={() => setPen(null)}
            />
          )}
            </>
          }
          map={shown}
          url={url}
          tokens={board!.tokens}
          areas={board!.areas ?? []}
          turn={board!.turn}
          me={membership.id}
          isHost={false}
          onMove={move}
          onDrag={(t, x, y) => live.current?.drag(t.id, x, y)}
          sliding={sliding}
          height="min(calc(62vh / var(--z, 1)), 640px)"
          drawings={board!.drawings ?? []}
          {...(extras && {
            draw: drawing && { kind: drawing.kind, color: drawing.color },
            onDrawn: drawn,
            canEditArea: mine,
            onPickArea: (a: Area | null) => setPickedArea(a?.id ?? null),
            onAreaMove: moveArea,
            pen: pen ? { color: pen } : null,
            onPen: (pts: [number, number][]) => void act(() => addDrawing({ session_id: sessionId, map_id: shown.id, points: tidyLine(pts), color: pen ?? "blue" })),
          })}
          tools={
            extras && (
              <>
                <button type="button" className={`btn mini${drawing ? " on" : ""}`} aria-pressed={!!drawing} onClick={() => (setPen(null), setPickedArea(null), setDrawing(drawing ? null : { ...lastArea, label: "" }))} title="Mark your spell's area: a cloud, a wall of fire…">
                  Mark an area
                </button>
                <button type="button" className={`btn mini${pen ? " on" : ""}`} aria-pressed={!!pen} onClick={() => (setDrawing(null), setPen(pen ? null : lastPen))}>
                  Draw
                </button>
              </>
            )
          }
        />
      ) : (
        <p className="muted">Loading the map…</p>
      )}
    </section>
  );
}
