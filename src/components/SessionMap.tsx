// Maps in sessions (docs/maps-in-sessions.md): the DM's Map tab (pick Workshop maps, show one to the players, place
// the party, move every token) and the players' board on their session page (see it live, move their own token).
// Data and live updates: src/board.ts; the board itself: Board.tsx; a map's picture: src/boardPicture.ts.
import { useEffect, useState } from "react";
import { useEscape } from "./useEscape";
import {
  addArea,
  addSessionMap,
  addTokens,
  boardError,
  freeSquares,
  removeArea,
  removeSessionMap,
  removeToken,
  saveFog,
  showMap,
  updateArea,
  updateSessionMap,
  backfillWalls,
  updateMapBoard,
  updateToken,
  type Area,
  type SessionMap,
  type Token,
} from "../board";
import { addDrawing, clearDrawings, tidyLine } from "../boardDrawings";
import { drawForSession } from "../boardPicture";
import { DARKVISIONS, LIGHTS } from "../vision";
import { hpOf } from "../combat";
import { loadEncounters, type Encounter } from "../encounters";
import { fillBits, newBits, packBits, type AreaGeom } from "../grid";
import { listMaps, loadNotes, sizeLabel, type MapNote, type MapRow } from "../maps";
import type { Membership } from "../sessions";
import { AreaEditor, NEW_AREA, NewAreaPanel, type AreaSettings } from "./AreaPanel";
import { Board } from "./Board";
import { missingFoes, MonstersPanel, placeFoes } from "./BoardMonsters";
import { FogPanel, NEW_FOG, type FogTool } from "./FogPanel";
import { MoreMenu } from "./Hero";
import { cardOf, OnlyYou } from "./Party";
import { PenPanel } from "./PenPanel";
import { NEW_WALLS, SightPanel } from "./SightPanel";
import { useBoard, usePicture } from "./useBoard";

const MIGRATION = "supabase/migrations/20261210_session_maps.sql";
const AREAS_MIGRATION = "supabase/migrations/20261210_session_areas.sql";
export const EXTRAS_MIGRATION = "supabase/migrations/20261210_board_extras.sql";

// ---------------------------------------------------------------- the DM

export function MapTab({ sessionId, userId, members, system }: { sessionId: string; userId: string; members: (Membership & { user_id: string })[]; system: string }) {
  const { state, setState, error, setError, reload, sliding, live } = useBoard(sessionId, userId, true);
  const [sel, setSel] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [workshop, setWorkshop] = useState<MapRow[] | null>(null);
  const [busy, setBusy] = useState("");
  const [picked, setPicked] = useState<Token | null>(null);
  // areas: the settings while drawing a new one (null: not drawing), the picked one
  const [drawing, setDrawing] = useState<AreaSettings | null>(null);
  const [lastArea, setLastArea] = useState<AreaSettings>(NEW_AREA);
  const [pickedArea, setPickedArea] = useState<string | null>(null);
  // fog: the tool while painting (null: not painting); monsters: the encounters list open
  const [fogTool, setFogTool] = useState<FogTool | null>(null);
  const [lastFog, setLastFog] = useState<FogTool>(NEW_FOG);
  const [monstersOpen, setMonstersOpen] = useState(false);
  const [encounters, setEncounters] = useState<Encounter[] | null>(null);
  // the DM's notes from the Workshop map (only its owner can read them), shown with the Notes button
  const [notes, setNotes] = useState<MapNote[]>([]);
  const [showNotes, setShowNotes] = useState(true);
  // the pen's colour while drawing lines (null: not drawing)
  const [pen, setPen] = useState<string | null>(null);
  const [lastPen, setLastPen] = useState("red");

  useEffect(() => {
    listMaps().then(setWorkshop, () => setWorkshop([]));
  }, []);

  const board = state && state !== "missing" ? state : null;
  // the encounters (and their fights, for the hit-point rings): read again whenever the turn moves or someone goes down
  const fightKey = `${board?.turn ?? ""}|${board?.tokens.filter((t) => t.down).length ?? 0}|${monstersOpen}`;
  useEffect(() => {
    loadEncounters(sessionId).then(setEncounters, () => setEncounters([]));
  }, [sessionId, fightKey]);
  const current = board?.maps.find((m) => m.id === sel) ?? board?.maps.find((m) => m.id === board.shown) ?? board?.maps[0] ?? null;
  const url = usePicture(current?.picture);
  const sourceId = current?.source_id ?? null;
  const sourceAt = current?.source_updated_at ?? "";
  useEffect(() => {
    setNotes([]);
    if (sourceId) loadNotes(sourceId).then(setNotes, () => setNotes([]));
  }, [sourceId, sourceAt]);
  // Escape closes the open tool's panel (Chrome QA 2026-12-10); a picked token or area goes first (Board.tsx)
  useEscape(() => {
    setDrawing(null);
    setPickedArea(null);
    setFogTool(null);
    setMonstersOpen(false);
    setPen(null);
  });
  // maps added before the Workshop's walls came along get them once (the saved change comes back live)
  const wallsUnset = current?.walls === "";
  const currentId = current?.id;
  useEffect(() => {
    if (wallsUnset && current) backfillWalls(current).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId, wallsUnset]);

  const act = async (label: string, f: () => Promise<void>) => {
    setBusy(label);
    setError("");
    try {
      await f();
      await reload();
    } catch (e) {
      setError(boardError(e));
    } finally {
      setBusy("");
    }
  };

  if (state === null)
    return error ? (
      <p className="err" role="alert">
        {error}
      </p>
    ) : (
      <p className="muted">Loading…</p>
    );
  if (state === "missing")
    return (
      <div className="stack">
        <OnlyYou>Only you see this.</OnlyYou>
        <p>Maps in sessions need one database update first: run {MIGRATION} in Supabase.</p>
      </div>
    );

  const source = (m: SessionMap) => workshop?.find((w) => w.id === m.source_id);
  const stale = (m: SessionMap) => {
    const s = source(m);
    return !!s && !!m.source_updated_at && s.updated > Date.parse(m.source_updated_at) + 1000;
  };
  const tokens = board!.tokens;
  // walls and light, several maps shown, players' areas and drawing: migration 20261210_board_extras.sql
  const extras = !!current && "lighting" in current;
  const needExtras = () => setError(`This needs one database update first: run ${EXTRAS_MIGRATION} in Supabase.`);
  const missingSeats = current ? members.filter((m) => !tokens.some((t) => t.map_id === current.id && t.member_id === m.id)) : [];

  const addMap = (row: MapRow) =>
    act("Drawing the map…", async () => {
      const pic = await drawForSession(row.id);
      const m = await addSessionMap(sessionId, { id: row.id, name: pic.name, updated: pic.updated }, pic);
      setSel(m.id);
      setAdding(false);
    });
  const refresh = (m: SessionMap) =>
    act("Drawing the map…", async () => {
      const pic = await drawForSession(m.source_id!);
      await updateSessionMap(m, { name: pic.name, updated: pic.updated }, pic);
    });
  const placeParty = (m: SessionMap) =>
    act("Placing the party…", async () => {
      const spots = freeSquares(m.w, m.h, tokens.filter((t) => t.map_id === m.id), missingSeats.length, { x: Math.min(2, m.w - 1), y: Math.min(2, m.h - 1) });
      await addTokens(
        missingSeats.slice(0, spots.length).map((seat, i) => ({
          session_id: sessionId,
          map_id: m.id,
          kind: "player" as const,
          member_id: seat.id,
          fighter: null,
          name: seat.summary?.name || "Player",
          picture: seat.summary?.portrait ?? null,
          size: "Medium",
          x: spots[i].x,
          y: spots[i].y,
          hidden: false,
          // darkvision from the character, when the board has a place for it
          ...(extras ? { sight: cardOf(seat, system).card?.darkvision ?? 0 } : {}),
        })),
      );
    });
  const move = async (t: Token, x: number, y: number) => {
    await updateToken(t.id, { x, y });
    setState((st) => (st && st !== "missing" ? { ...st, tokens: st.tokens.map((o) => (o.id === t.id ? { ...o, x, y } : o)) } : st));
  };
  const areas = board!.areas;
  const areaPicked = areas?.find((a) => a.id === pickedArea) ?? null;
  const startArea = () => {
    if (areas === null) return setError(`Areas need one database update first: run ${AREAS_MIGRATION} in Supabase.`);
    const on = !drawing;
    only(on ? "area" : null);
    // the look carries over to the next area, the label doesn't (Chrome QA 2026-12-10)
    setDrawing(on ? { ...lastArea, label: "" } : null);
  };
  const drawn = (geom: AreaGeom) => {
    const s = drawing;
    if (!s || !current) return;
    setDrawing(null);
    void act("", async () => {
      const a = await addArea({ session_id: sessionId, map_id: current.id, geom, color: s.color, label: s.label.trim(), difficult: s.difficult, hidden: s.hidden });
      // on the board now, not only when the live update arrives (it merges by id)
      setState((st) => (st && st !== "missing" && st.areas ? { ...st, areas: [...st.areas.filter((o) => o.id !== a.id), a] } : st));
      setPickedArea(a.id);
    });
  };
  const changeArea = (patch: Parameters<typeof updateArea>[1]) =>
    areaPicked &&
    act("", async () => {
      await updateArea(areaPicked.id, patch);
      if (patch.hidden) live.current?.gone(areaPicked.id);
    });
  const moveArea = async (a: Area, geom: AreaGeom) => {
    await updateArea(a.id, { geom });
    setState((st) => (st && st !== "missing" && st.areas ? { ...st, areas: st.areas.map((o) => (o.id === a.id ? { ...o, geom } : o)) } : st));
  };
  const dropArea = () =>
    areaPicked &&
    act("", async () => {
      await removeArea(areaPicked.id);
      live.current?.gone(areaPicked.id);
      setPickedArea(null);
    });
  // one panel at a time over the board: an area, the fog or the monsters
  const only = (which: "area" | "fog" | "monsters" | "sight" | "pen" | null) => {
    if (which !== "area") setDrawing(null);
    if (which !== "fog" && which !== "sight") setFogTool(null);
    if (which !== "monsters") setMonstersOpen(false);
    if (which !== "pen") setPen(null);
    setPickedArea(null);
  };
  const sightOpen = fogTool?.layer === "walls";
  const paintedFog = (bits: string, layer: "fog" | "walls") => current && act("", () => (layer === "walls" ? updateMapBoard(current.id, { blocked: bits }) : saveFog(current.id, bits)));
  const penDone = (pts: [number, number][]) =>
    current && pen && act("", async () => void (await addDrawing({ session_id: sessionId, map_id: current.id, points: tidyLine(pts), color: pen })));
  const partyMarker = (m: SessionMap) =>
    act("", async () => {
      const [at] = freeSquares(m.w, m.h, tokens.filter((t) => t.map_id === m.id), 1, { x: Math.floor(m.w / 2), y: Math.floor(m.h / 2) });
      if (at) await addTokens([{ session_id: sessionId, map_id: m.id, kind: "other", member_id: null, fighter: null, name: "The party", picture: null, size: "Medium", x: at.x, y: at.y, hidden: false }]);
    });
  const fogAll = (hide: boolean) => {
    if (!current) return;
    const b = newBits(current.w, current.h);
    if (hide) fillBits(b, current.w, current.h, { x: 0, y: 0 }, { x: current.w - 1, y: current.h - 1 }, true);
    void act("", () => saveFog(current.id, packBits(b), hide));
  };
  const onThisMap = current ? tokens.filter((t) => t.map_id === current.id) : [];
  const placeEncounter = (e: Encounter, hidden: boolean) =>
    current && act("Putting the monsters on the map…", () => placeFoes(sessionId, current, onThisMap, missingFoes(e, onThisMap), hidden, extras));
  // the fight in progress (the latest started one): hit points for the DM's rings, by token
  const fight = encounters?.find((e) => e.combat?.started)?.combat;
  const hp: Record<string, { cur: number; max: number }> = {};
  if (fight)
    for (const t of onThisMap) {
      const f = t.fighter ? fight.fighters.find((x) => x.id === t.fighter) : undefined;
      const cur = f ? hpOf(f) : null;
      if (f?.hpMax && cur != null) hp[t.id] = { cur, max: f.hpMax };
    }
  const pickedTok = picked ? tokens.find((t) => t.id === picked.id) ?? null : null;
  const toggleHidden = (t: Token) =>
    act("", async () => {
      await updateToken(t.id, { hidden: !t.hidden });
      if (!t.hidden) live.current?.gone(t.id);
    });
  const dropToken = (t: Token) =>
    act("", async () => {
      await removeToken(t.id);
      live.current?.gone(t.id);
      setPicked(null);
    });

  const strip = (
    <div className="smap-strip" role="list" aria-label="Maps for this session">
      {board!.maps.map((m) => (
        <button key={m.id} type="button" role="listitem" className={`smap-card${current?.id === m.id ? " on" : ""}`} aria-pressed={current?.id === m.id} onClick={() => (setSel(m.id), setAdding(false))}>
          {source(m)?.thumb ? <img src={source(m)!.thumb!} alt="" /> : <span className="smap-blank" />}
          <span className="smap-name">{m.name}</span>
          {board!.shown === m.id ? <span className="pill">On the board</span> : m.shown && board!.shown ? <span className="pill">Also shown</span> : null}
        </button>
      ))}
      <button type="button" className={`smap-card smap-add${adding ? " on" : ""}`} aria-expanded={adding} onClick={() => setAdding((a) => !a)}>
        + Add a map
      </button>
    </div>
  );

  const picker = adding && (
    <div className="stack">
      <h3>Your Workshop maps</h3>
      {workshop === null ? (
        <p className="muted">Loading…</p>
      ) : workshop.length === 0 ? (
        <p className="muted">No maps yet. Make one in the Workshop.</p>
      ) : (
        <div className="smap-pick">
          {workshop.map((w) => (
            <button key={w.id} type="button" className="smap-card" disabled={!!busy} onClick={() => addMap(w)}>
              {w.thumb ? <img src={w.thumb} alt="" /> : <span className="smap-blank" />}
              <span className="smap-name">{w.name}</span>
              <span className="muted">{sizeLabel(w.ft)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="stack smap">
      <OnlyYou>Players see only the map on the board, and only their own token moves for them.</OnlyYou>
      {strip}
      {busy && (
        <p className="muted" role="status">
          {busy}
        </p>
      )}
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      {picker}
      {!adding && current && (
        <>
          <div className="smap-head">
            <h3>{current.name}</h3>
            <div className="board-tools">
              {missingSeats.length > 0 && (
                <button type="button" className="btn" disabled={!!busy} onClick={() => placeParty(current)}>
                  Add the party ({missingSeats.length})
                </button>
              )}
              {stale(current) && (
                <button type="button" className="btn" disabled={!!busy} onClick={() => refresh(current)} title="The map changed in the Workshop">
                  Update the map
                </button>
              )}
              {extras && board!.shown && board!.shown !== current.id && (
                <button type="button" className="btn" disabled={!!busy} onClick={() => act("", () => updateMapBoard(current.id, { shown: !current.shown }))} title="Players see this map too, beside the one on the board">
                  {current.shown ? "Stop showing it too" : "Also show to players"}
                </button>
              )}
              {board!.shown === current.id ? (
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  onClick={() =>
                    act("", async () => {
                      await showMap(sessionId, null);
                      // maps shown beside it go too (else they'd come back with the next map shown)
                      for (const m of board!.maps) if (m.shown) await updateMapBoard(m.id, { shown: false });
                    })
                  }
                >
                  Hide the board
                </button>
              ) : (
                <button type="button" className="btn primary" disabled={!!busy} onClick={() => act("", () => showMap(sessionId, current.id))}>
                  Show to players
                </button>
              )}
              <MoreMenu label={`More actions for ${current.name}`}>
                <button
                  type="button"
                  className="danger"
                  onClick={() => confirm(`Remove "${current.name}" from this session? Its tokens go too. The map stays in your Workshop.`) && act("", async () => (await removeSessionMap(current), setSel(null)))}
                >
                  Remove from the session…
                </button>
                <button type="button" onClick={() => partyMarker(current)}>
                  Add a party marker
                </button>
              </MoreMenu>
            </div>
          </div>
          {url ? (
            <Board
              key={current.id}
              panel={
                <>
                {drawing && (
                  <NewAreaPanel
                    s={drawing}
                    onChange={(s) => (setDrawing(s), setLastArea(s))}
                    onCancel={() => setDrawing(null)}
                  />
                )}
                {!drawing && areaPicked && <AreaEditor area={areaPicked} onChange={changeArea} onRemove={dropArea} />}
                {sightOpen && fogTool && (
                  <SightPanel
                    map={current}
                    tool={fogTool}
                    onTool={setFogTool}
                    onMap={(patch) => act("", () => updateMapBoard(current.id, patch))}
                    onClearWalls={() => act("", () => updateMapBoard(current.id, { blocked: "" }))}
                    onDone={() => setFogTool(null)}
                  />
                )}
                {pen && <PenPanel color={pen} onColor={(c) => (setPen(c), setLastPen(c))} onClear={() => act("", () => clearDrawings(current.id, userId))} onClearAll={() => act("", () => clearDrawings(current.id))} onDone={() => setPen(null)} />}
                {fogTool && !sightOpen && <FogPanel tool={fogTool} onChange={(t) => (setFogTool(t), setLastFog(t))} onAll={fogAll} onDone={() => setFogTool(null)} />}
                {monstersOpen && <MonstersPanel encounters={encounters} onMap={onThisMap} busy={!!busy} onPlace={placeEncounter} onClose={() => setMonstersOpen(false)} />}
                </>
              }
              areas={areas ?? []}
              draw={drawing && { kind: drawing.kind, color: drawing.color }}
              onDrawn={drawn}
              onPickArea={(a) => setPickedArea(a?.id ?? null)}
              onAreaMove={moveArea}
              fogTool={fogTool}
              onFog={paintedFog}
              turn={board!.turn}
              hp={hp}
              drawings={board!.drawings ?? []}
              pen={pen ? { color: pen } : null}
              onPen={penDone}
              notes={showNotes ? notes : undefined}
              map={current}
              url={url}
              tokens={tokens}
              isHost
              onMove={move}
              onDrag={(t, x, y) => live.current?.drag(t.id, x, y)}
              sliding={sliding}
              onPick={setPicked}
              tools={
                <>
                  <button type="button" className={`btn mini${drawing ? " on" : ""}`} aria-pressed={!!drawing} onClick={startArea} title="Mark an area on the map: a spell, a fire, a trap…">
                    Mark an area
                  </button>
                  <button type="button" className={`btn mini${fogTool ? " on" : ""}`} aria-pressed={!!fogTool} onClick={() => (only(fogTool ? null : "fog"), setFogTool(fogTool ? null : lastFog))} title="Hide parts of the map from players, reveal them as the party explores">
                    Fog
                  </button>
                  <button type="button" className={`btn mini${monstersOpen ? " on" : ""}`} aria-pressed={monstersOpen} onClick={() => (only(monstersOpen ? null : "monsters"), setMonstersOpen(!monstersOpen))}>
                    Monsters
                  </button>
                  <button type="button" className={`btn mini${sightOpen ? " on" : ""}`} aria-pressed={sightOpen} onClick={() => (extras ? (only(sightOpen ? null : "sight"), setFogTool(sightOpen ? null : NEW_WALLS)) : needExtras())} title="Walls that block movement and sight; light and darkness">
                    Walls and light
                  </button>
                  <button type="button" className={`btn mini${pen ? " on" : ""}`} aria-pressed={!!pen} onClick={() => (board!.drawings === null ? needExtras() : (only(pen ? null : "pen"), setPen(pen ? null : lastPen)))}>
                    Draw
                  </button>
                  {notes.length > 0 && (
                    <button type="button" className={`btn mini${showNotes ? " on" : ""}`} aria-pressed={showNotes} onClick={() => setShowNotes(!showNotes)} title="Your notes from the Workshop map">
                      Notes
                    </button>
                  )}
                  {pickedTok && (
                    <>
                      <span className="spacer" />
                      {extras && (
                        <select className="mini-select" aria-label={`Light ${pickedTok.name || "it"} carries`} value={pickedTok.light ?? 0} onChange={(e) => act("", () => updateToken(pickedTok.id, { light: +e.target.value || null }))}>
                          {LIGHTS.map((l) => (
                            <option key={l.ft} value={l.ft}>
                              {l.ft ? `${l.name} (${l.ft} ft)` : l.name}
                            </option>
                          ))}
                        </select>
                      )}
                      {extras && (
                        <select className="mini-select" aria-label={`${pickedTok.name || "Its"} darkvision`} value={pickedTok.sight ?? 0} onChange={(e) => act("", () => updateToken(pickedTok.id, { sight: +e.target.value || null }))}>
                          {[...new Set([...DARKVISIONS, pickedTok.sight ?? 0])].sort((a, b) => a - b).map((d) => (
                            <option key={d} value={d}>
                              {d ? `Darkvision ${d} ft` : "No darkvision"}
                            </option>
                          ))}
                        </select>
                      )}
                      {pickedTok.kind !== "player" && (
                        <button type="button" className="btn mini" onClick={() => toggleHidden(pickedTok)}>
                          {pickedTok.hidden ? `Show ${pickedTok.name || "it"} to players` : `Hide ${pickedTok.name || "it"} from players`}
                        </button>
                      )}
                      <button type="button" className="btn mini" onClick={() => dropToken(pickedTok)}>
                        Take {pickedTok.name || "token"} off the map
                      </button>
                    </>
                  )}
                </>
              }
            />
          ) : (
            <p className="muted">Loading the map…</p>
          )}
        </>
      )}
      {!adding && !current && <p className="muted">Add a map from your Workshop to play on it with the party.</p>}
    </div>
  );
}
