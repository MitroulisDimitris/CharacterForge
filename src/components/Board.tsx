// Maps in sessions: the board itself (docs/maps-in-sessions.md §1, §3). The map picture in a pan / zoom view, the
// grid drawn over it, and the tokens as real buttons. The same board for the DM and players: who may move what is
// decided by `canMove`. Moving: drag (mouse) or tap the token, then tap a square (phones); arrow keys move a picked
// token one square. While moving, the cheapest route and its cost in feet show (grid rules: src/grid.ts).
// Areas (BoardAreas.tsx): the DM draws them with `draw` set, picks one with a click and drags it to move it; an area
// marked difficult makes its squares cost double for every move.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Area, SessionMap, Token } from "../board";
import { allFogged, areaSquares, fillBits, filled, packBits, paintBits, route, rulerFeet, setBit, shiftArea, sizeDrawn, sizeSquares, unpackBits, type AreaGeom, type Bits, type Grid, type Square } from "../grid";
import { hasEdges, unpackEdges } from "../edges";
import { BoardAreas } from "./BoardAreas";
import { BoardNotes } from "./BoardNotes";
import { BoardDrawings } from "./BoardDrawings";
import type { Drawing } from "../boardDrawings";
import type { MapNote } from "../maps";
import { BoardEdges, BoardFog } from "./BoardFog";
import { useSmoothHeight } from "./smooth";
import { useEscape } from "./useEscape";
import { tokenSeen, unseenOf, useSight } from "./BoardSight";

type View = { x: number; y: number; s: number };

export interface BoardProps {
  map: SessionMap;
  /** Signed link to the map picture. */
  url: string;
  tokens: Token[];
  /** My seat (players): my own token is outlined and "Find me" goes to it. */
  me?: string | null;
  /** The DM moves every token; a player only their own. */
  isHost: boolean;
  /** Save a move (the board shows it at once and keeps it while saving). */
  onMove: (t: Token, x: number, y: number) => Promise<void>;
  /** A token is being dragged (for the live broadcast). */
  onDrag?: (t: Token, x: number, y: number) => void;
  /** Where others are dragging tokens right now (not saved yet). */
  sliding?: Record<string, Square>;
  /** The picked token, for the DM's tools beside the board. */
  onPick?: (t: Token | null) => void;
  /** Extra buttons for the toolbar (the DM's). */
  tools?: ReactNode;
  /** A tool's panel (areas, fog, walls, pen, monsters, a picked token's choices): between the toolbar and the map, gliding
   *  open and shut, so the toolbar's buttons never move under the pointer (rule 18; Chrome QA 2026-12-10). */
  panel?: ReactNode;
  /** The board's greatest height (CSS); it follows the map's shape below that. */
  height?: string;
  /** Areas on this session's maps (the ones this person may see). */
  areas?: Area[];
  /** The DM is drawing an area of this kind (drag on the map); null: not drawing. */
  draw?: { kind: AreaGeom["kind"]; color: string } | null;
  /** An area was drawn. */
  onDrawn?: (g: AreaGeom) => void;
  /** The picked area (DM), for the tools beside the board. */
  onPickArea?: (a: Area | null) => void;
  /** Save an area dragged somewhere else (DM). */
  onAreaMove?: (a: Area, g: AreaGeom) => Promise<void>;
  /** The DM is painting fog: reveal or hide, a brush of `size` squares or a rectangle. */
  fogTool?: { mode: "reveal" | "hide"; size: number; rect: boolean; layer?: "fog" | "walls" } | null;
  /** Fog or walls painted (packed bits, 1 = hidden / a wall). */
  onFog?: (bits: string, layer: "fog" | "walls") => void;
  /** The token whose turn it is (glows). */
  turn?: string | null;
  /** Hit points by token id, for the DM's rings. */
  hp?: Record<string, { cur: number; max: number }>;
  /** The DM's notes from the Workshop map (DM only). */
  notes?: MapNote[];
  /** Areas this person may pick and move (players: their own); all when left out. */
  canEditArea?: (a: Area) => boolean;
  /** Lines drawn during play, and the pen while drawing one (null: not drawing). */
  drawings?: Drawing[];
  pen?: { color: string } | null;
  onPen?: (points: [number, number][]) => void;
}

const MIN_HIT = 44;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

export function Board({ map, url, tokens, me, isHost, onMove, onDrag, sliding, onPick, tools, panel, height = "min(calc(70vh / var(--z, 1)), 720px)", areas = [], draw = null, onDrawn, onPickArea, onAreaMove, fogTool = null, onFog, turn = null, hp, notes, canEditArea, drawings = [], pen = null, onPen }: BoardProps) {
  const box = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  useSmoothHeight(slot);
  const [view, setView] = useState<View>({ x: 0, y: 0, s: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const [fitS, setFitS] = useState(1);
  const [picked, setPicked] = useState<string | null>(null);
  const [grid, setGrid] = useState(true);
  const [ruler, setRuler] = useState(false);
  const [rule, setRule] = useState<{ a: Square; b: Square } | null>(null);
  const [hover, setHover] = useState<Square | null>(null);
  // a token on its way: shown where it's going until the saved position comes back
  const [moving, setMoving] = useState<Record<string, Square>>({});
  const [drag, setDrag] = useState<{ id: string; from: Square; at: Square } | null>(null);
  const [note, setNote] = useState<{ text: string; at: Square } | null>(null);
  const [loaded, setLoaded] = useState(false);
  // fog: the saved one, or the one being painted until the saved one catches up
  const savedFog = useMemo(() => unpackBits(map.fog, map.w, map.h), [map.fog, map.w, map.h]);
  const [fogLocal, setFogLocal] = useState<Bits | null>(null);
  useEffect(() => setFogLocal(null), [map.fog]);
  const fog = fogLocal ?? savedFog;
  // walls (the map's blocking squares): painted with the same tool, `layer: "walls"`
  const savedWalls = useMemo(() => unpackBits(map.blocked, map.w, map.h), [map.blocked, map.w, map.h]);
  const [wallsLocal, setWallsLocal] = useState<Bits | null>(null);
  useEffect(() => setWallsLocal(null), [map.blocked]);
  const walls = wallsLocal ?? savedWalls;
  // the Workshop map's walls: thin, between squares (edges.ts)
  const edges = useMemo(() => unpackEdges(map.walls, map.w, map.h), [map.walls, map.w, map.h]);
  const anyWalls = walls.some((b) => b !== 0) || hasEdges(edges);
  const onWalls = fogTool?.layer === "walls";
  const fogOn = fog.some((x) => x !== 0);
  const [fogRect, setFogRect] = useState<{ a: Square; b: Square } | null>(null);
  const [err, setErr] = useState("");
  const [pickedArea, setPickedArea] = useState<string | null>(null);
  const [drawing, setDrawing] = useState<AreaGeom | null>(null);
  const [areaDrag, setAreaDrag] = useState<{ id: string; geom: AreaGeom } | null>(null);
  // an area on its way somewhere else: shown there until the saved one comes back
  const [areaMoving, setAreaMoving] = useState<Record<string, AreaGeom>>({});
  // a line being drawn with the pen; kept until the saved one arrives
  const [penLine, setPenLine] = useState<[number, number][] | null>(null);
  useEffect(() => setPenLine(null), [drawings.length]);
  const W = map.w * map.px, H = map.h * map.px;
  const mapAreas = areas.filter((a) => a.map_id === map.id).map((a) => (areaMoving[a.id] ? { ...a, geom: areaMoving[a.id] } : a));
  const areasKey = mapAreas.map((a) => `${a.id}:${a.difficult ? JSON.stringify(a.geom) : ""}`).join("|");

  // the grid for moves: the map's own difficult / blocking squares, plus every area marked difficult
  const g: Grid = useMemo(() => {
    const difficult = unpackBits(map.difficult, map.w, map.h);
    for (const a of mapAreas) if (a.difficult) for (const i of areaSquares(a.geom, map.w, map.h)) setBit(difficult, i, true);
    return { w: map.w, h: map.h, difficult, blocked: walls, edges };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map.w, map.h, map.difficult, walls, edges, areasKey]);
  const onMap = tokens.filter((t) => t.map_id === map.id);
  const posOf = (t: Token): Square => (drag?.id === t.id ? drag.at : moving[t.id] ?? sliding?.[t.id] ?? { x: t.x, y: t.y });
  const canMove = (t: Token) => isHost || (t.kind === "player" && !!me && t.member_id === me);
  const pickedToken = onMap.find((t) => t.id === picked) ?? null;

  // drop an area's move once the saved one has arrived
  useEffect(() => {
    setAreaMoving((m) => {
      let changed = false;
      const next = { ...m };
      for (const a of areas) if (next[a.id] && JSON.stringify(next[a.id]) === JSON.stringify(a.geom)) (delete next[a.id], (changed = true));
      return changed ? next : m;
    });
  }, [areas]);
  const pickArea = (a: Area | null) => {
    setPickedArea(a?.id ?? null);
    onPickArea?.(a);
  };
  useEffect(() => {
    if (pickedArea && !mapAreas.some((a) => a.id === pickedArea)) pickArea(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areasKey, pickedArea]);
  useEffect(() => {
    if (draw) (pick(null), pickArea(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw?.kind]);

  // drop a move once the saved position has arrived
  useEffect(() => {
    setMoving((m) => {
      let changed = false;
      const next = { ...m };
      for (const t of tokens) if (next[t.id] && next[t.id].x === t.x && next[t.id].y === t.y) (delete next[t.id], (changed = true));
      return changed ? next : m;
    });
  }, [tokens]);

  // fit the map in the box (on open and when the box changes size)
  const fit = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const s = Math.min(el.clientWidth / W, el.clientHeight / H);
    setFitS(s);
    setView({ s, x: (el.clientWidth - W * s) / 2, y: (el.clientHeight - H * s) / 2 });
  }, [W, H]);
  useEffect(() => {
    fit();
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let last = `${el.clientWidth}x${el.clientHeight}`;
    const ro = new ResizeObserver(() => {
      const now = `${el.clientWidth}x${el.clientHeight}`;
      if (now !== last) (last = now), fit();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit, map.id]);

  const zoomAt = (k: number, cx: number, cy: number) => {
    const v = viewRef.current;
    const s = clamp(v.s * k, fitS * 0.5, Math.max(4, fitS * 2));
    const r = s / v.s;
    setView({ s, x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r });
  };
  const centerOn = (sq: Square, n = 1) => {
    const el = box.current;
    if (!el) return;
    const s = Math.max(viewRef.current.s, Math.min(2, fitS * 3));
    setView({ s, x: el.clientWidth / 2 - (sq.x + n / 2) * map.px * s, y: el.clientHeight / 2 - (sq.y + n / 2) * map.px * s });
  };

  /** How much bigger the board shows on screen than its own CSS pixels: the app's size setting (CSS zoom, src/uiSize.ts)
   *  makes pointer positions screen pixels while the view's offsets stay in the board's own. */
  const zoomOf = () => {
    const el = box.current;
    return el && el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth || 1 : 1;
  };
  /** A pointer position in the board box's own pixels. */
  const local = (clientX: number, clientY: number) => {
    const r = box.current!.getBoundingClientRect(), k = zoomOf();
    return { x: (clientX - r.left) / k, y: (clientY - r.top) / k };
  };
  const squareAt = (clientX: number, clientY: number): Square | null => {
    if (!box.current) return null;
    const l = local(clientX, clientY), v = viewRef.current;
    const x = Math.floor((l.x - v.x) / v.s / map.px), y = Math.floor((l.y - v.y) / v.s / map.px);
    return x < 0 || y < 0 || x >= map.w || y >= map.h ? null : { x, y };
  };

  const pick = (t: Token | null) => {
    setPicked(t?.id ?? null);
    onPick?.(t);
    if (t && pickedArea) pickArea(null);
  };
  // Escape first lets go of a picked token or area; only then does it close the tool's panel (SessionMap, PlayerBoard)
  useEscape(() => {
    if (!picked && !pickedArea) return false;
    pick(null);
    pickArea(null);
  }, true, true);
  /** One dab of the fog brush (a fresh copy each time, so the canvas redraws). */
  const paintFog = (sq: Square) => {
    if (!fogTool) return;
    (onWalls ? setWallsLocal : setFogLocal)((cur) => {
      const b = new Uint8Array(cur ?? (onWalls ? savedWalls : savedFog));
      paintBits(b, map.w, map.h, sq, fogTool.size, fogTool.mode === "hide");
      return b;
    });
  };
  /** Where the pointer is, in squares (not rounded). */
  const pointAt = (clientX: number, clientY: number) => {
    const l = local(clientX, clientY), v = viewRef.current;
    return { x: clamp((l.x - v.x) / v.s / map.px, 0, map.w), y: clamp((l.y - v.y) / v.s / map.px, 0, map.h) };
  };
  /** The area drawn from one point to another, snapped to the grid (circles on a grid corner, lines square to square). */
  const shapeFrom = (kind: AreaGeom["kind"], a: { x: number; y: number }, b: { x: number; y: number }): AreaGeom => {
    if (kind === "cone") {
      // the origin on a corner or the middle of a square's edge; the length in whole squares
      const ox = Math.round(a.x * 2) / 2, oy = Math.round(a.y * 2) / 2, d = Math.hypot(b.x - ox, b.y - oy), L = Math.max(1, Math.round(d));
      const r2 = (v: number) => Math.round(v * 100) / 100;
      return d ? { kind, x: ox, y: oy, x2: r2(ox + ((b.x - ox) / d) * L), y2: r2(oy + ((b.y - oy) / d) * L) } : { kind, x: ox, y: oy, x2: ox + 1, y2: oy };
    }
    if (kind === "circle") {
      const cx = Math.round(a.x * 2) / 2, cy = Math.round(a.y * 2) / 2;
      return { kind, x: cx, y: cy, r: Math.max(1, Math.round(Math.hypot(b.x - cx, b.y - cy))) };
    }
    const sa = { x: clamp(Math.floor(a.x), 0, map.w - 1), y: clamp(Math.floor(a.y), 0, map.h - 1) }, sb = { x: clamp(Math.floor(b.x), 0, map.w - 1), y: clamp(Math.floor(b.y), 0, map.h - 1) };
    if (kind === "line") return { kind, x1: sa.x + 0.5, y1: sa.y + 0.5, x2: sb.x + 0.5, y2: sb.y + 0.5 };
    return { kind, x: Math.min(sa.x, sb.x), y: Math.min(sa.y, sb.y), w: Math.abs(sa.x - sb.x) + 1, h: Math.abs(sa.y - sb.y) + 1 };
  };
  useEffect(() => {
    if (picked && !onMap.some((t) => t.id === picked)) pick(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onMap.length, picked]);

  /** Squares other tokens fill (they count as difficult terrain for the one moving). */
  const othersOf = (t: Token) => {
    const s = new Set<number>();
    for (const o of onMap) if (o.id !== t.id && !o.hidden) for (const i of filled(g, posOf(o), sizeSquares(o.size))) s.add(i);
    return s;
  };
  const routeFor = (t: Token, to: Square) => route(g, { x: t.x, y: t.y }, to, { n: sizeSquares(t.size), others: othersOf(t) }, 240);

  const commit = async (t: Token, to: Square) => {
    const n = sizeSquares(t.size);
    const x = clamp(to.x, 0, map.w - n), y = clamp(to.y, 0, map.h - n);
    if (x === t.x && y === t.y) return;
    const r = routeFor(t, { x, y });
    // players can't walk through walls (the DM places tokens anywhere)
    if (!isHost && anyWalls && !route(g, { x: t.x, y: t.y }, { x, y }, { n, others: othersOf(t) })) {
      setErr("A wall is in the way.");
      return;
    }
    setMoving((m) => ({ ...m, [t.id]: { x, y } }));
    setNote({ text: r ? `${r.feet} ft` : `${rulerFeet(t, { x, y })} ft`, at: { x, y } });
    window.setTimeout(() => setNote((nt) => (nt && nt.at.x === x && nt.at.y === y ? null : nt)), 2200);
    try {
      setErr("");
      await onMove(t, x, y);
    } catch (e) {
      setMoving((m) => {
        const next = { ...m };
        delete next[t.id];
        return next;
      });
      setErr(e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e));
    }
  };

  // ---------------------------------------------------------------- pointers: pan, pinch, drag a token, ruler, tap a square
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<
    | { kind: "pan"; sx: number; sy: number; vx: number; vy: number; moved: boolean; tok?: Token }
    | { kind: "pinch"; d: number; s: number; cx: number; cy: number; vx: number; vy: number }
    | { kind: "token"; t: Token; sx: number; sy: number; moved: boolean }
    | { kind: "ruler"; a: Square }
    | { kind: "draw"; a: { x: number; y: number } }
    | { kind: "fog"; a: Square }
    | { kind: "area"; area: Area; from: Square; moved: boolean }
    | { kind: "pen" }
    | null
  >(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const el = box.current!;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture?.(e.pointerId);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const c = local((a.x + b.x) / 2, (a.y + b.y) / 2);
      gesture.current = { kind: "pinch", d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: view.s, cx: c.x, cy: c.y, vx: view.x, vy: view.y };
      setDrag(null);
      setDrawing(null);
      setAreaDrag(null);
      return;
    }
    // painting walls, a tap on a token still picks it (to give it a light)
    if (fogTool && onFog && !(fogTool.layer === "walls" && (e.target as HTMLElement).closest("[data-token]"))) {
      const sq = squareAt(e.clientX, e.clientY);
      if (sq) {
        gesture.current = { kind: "fog", a: sq };
        if (fogTool.rect) setFogRect({ a: sq, b: sq });
        else paintFog(sq);
      }
      return;
    }
    if (pen && onPen) {
      gesture.current = { kind: "pen" };
      const p = pointAt(e.clientX, e.clientY);
      setPenLine([[p.x, p.y]]);
      return;
    }
    if (draw && onDrawn) {
      let a = pointAt(e.clientX, e.clientY);
      // a circle started on a creature is centred on it
      const on = draw.kind === "circle" ? (e.target as HTMLElement).closest<HTMLElement>("[data-token]") : null;
      const st = on ? onMap.find((x) => x.id === on.dataset.token) : undefined;
      if (st) a = { x: posOf(st).x + sizeSquares(st.size) / 2, y: posOf(st).y + sizeSquares(st.size) / 2 };
      else if (draw.kind === "circle") a = { x: Math.round(a.x), y: Math.round(a.y) };
      gesture.current = { kind: "draw", a };
      setDrawing(shapeFrom(draw.kind, a, a));
      return;
    }
    const tokenEl = (e.target as HTMLElement).closest<HTMLElement>("[data-token]");
    const t = tokenEl ? onMap.find((x) => x.id === tokenEl.dataset.token) : undefined;
    // an area (the DM's): picked with a tap, dragged to move it; not while a token waits for its square
    const areaEl = !t && !ruler && onAreaMove && !(pickedToken && canMove(pickedToken)) ? (e.target as Element).closest<SVGElement>("[data-area]") : null;
    const area = areaEl ? mapAreas.find((a) => a.id === areaEl.dataset.area && (canEditArea?.(a) ?? true)) : undefined;
    if (area) {
      const sq = squareAt(e.clientX, e.clientY) ?? { x: 0, y: 0 };
      gesture.current = { kind: "area", area, from: sq, moved: false };
      return;
    }
    if (t && canMove(t) && !ruler) {
      gesture.current = { kind: "token", t, sx: e.clientX, sy: e.clientY, moved: false };
      return;
    }
    if (ruler) {
      const a = squareAt(e.clientX, e.clientY);
      if (a) {
        gesture.current = { kind: "ruler", a };
        setRule({ a, b: a });
        return;
      }
    }
    gesture.current = { kind: "pan", sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false, tok: t };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const gs = gesture.current;
    if (!gs) {
      if (e.pointerType === "mouse" && pickedToken && canMove(pickedToken)) setHover(squareAt(e.clientX, e.clientY));
      return;
    }
    if (gs.kind === "pinch" && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const s = clamp((gs.s * Math.hypot(a.x - b.x, a.y - b.y)) / gs.d, fitS * 0.5, Math.max(4, fitS * 2));
      const r = s / gs.s;
      setView({ s, x: gs.cx - (gs.cx - gs.vx) * r, y: gs.cy - (gs.cy - gs.vy) * r });
    } else if (gs.kind === "pan") {
      const k = zoomOf(), dx = (e.clientX - gs.sx) / k, dy = (e.clientY - gs.sy) / k;
      if (Math.abs(dx) + Math.abs(dy) > 6) gs.moved = true;
      if (gs.moved) setView((v) => ({ ...v, x: gs.vx + dx, y: gs.vy + dy }));
    } else if (gs.kind === "token") {
      if (!gs.moved && Math.abs(e.clientX - gs.sx) + Math.abs(e.clientY - gs.sy) > 6) gs.moved = true;
      if (!gs.moved) return;
      const sq = squareAt(e.clientX, e.clientY);
      if (!sq) return;
      const n = sizeSquares(gs.t.size);
      const at = { x: clamp(sq.x - Math.floor((n - 1) / 2), 0, map.w - n), y: clamp(sq.y - Math.floor((n - 1) / 2), 0, map.h - n) };
      setDrag((d) => (d && d.at.x === at.x && d.at.y === at.y ? d : { id: gs.t.id, from: { x: gs.t.x, y: gs.t.y }, at }));
      if (!gs.t.hidden) onDrag?.(gs.t, at.x, at.y);
    } else if (gs.kind === "ruler") {
      const b = squareAt(e.clientX, e.clientY);
      if (b) setRule({ a: gs.a, b });
    } else if (gs.kind === "fog" && fogTool) {
      const sq = squareAt(e.clientX, e.clientY);
      if (sq && fogTool.rect) setFogRect({ a: gs.a, b: sq });
      else if (sq) paintFog(sq);
    } else if (gs.kind === "pen") {
      const p = pointAt(e.clientX, e.clientY);
      setPenLine((l) => (l ? [...l, [p.x, p.y]] : l));
    } else if (gs.kind === "draw" && draw) {
      setDrawing(shapeFrom(draw.kind, gs.a, pointAt(e.clientX, e.clientY)));
    } else if (gs.kind === "area") {
      const sq = squareAt(e.clientX, e.clientY);
      if (!sq) return;
      const dx = sq.x - gs.from.x, dy = sq.y - gs.from.y;
      if (dx || dy) gs.moved = true;
      if (gs.moved) setAreaDrag({ id: gs.area.id, geom: shiftArea(gs.area.geom, dx, dy) });
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    const gs = gesture.current;
    if (gs?.kind === "pinch") {
      if (pointers.current.size === 0) gesture.current = null;
      return;
    }
    gesture.current = null;
    if (!gs) return;
    if (gs.kind === "fog") {
      let b = onWalls ? walls : fog;
      if (fogTool?.rect && fogRect) {
        b = new Uint8Array(b);
        fillBits(b, map.w, map.h, fogRect.a, fogRect.b, fogTool.mode === "hide");
        (onWalls ? setWallsLocal : setFogLocal)(b);
        setFogRect(null);
      }
      onFog?.(packBits(b), onWalls ? "walls" : "fog");
      return;
    }
    if (gs.kind === "pen") {
      const l = penLine;
      if (l && l.length > 1) onPen?.(l);
      else setPenLine(null);
      return;
    }
    if (gs.kind === "draw") {
      const d = drawing;
      setDrawing(null);
      if (d && onDrawn) onDrawn(d);
      return;
    }
    if (gs.kind === "area") {
      const a = gs.area, moved = areaDrag;
      setAreaDrag(null);
      if (!gs.moved || !moved) {
        pick(null);
        pickArea(pickedArea === a.id ? null : a);
        return;
      }
      pickArea(a);
      setAreaMoving((m) => ({ ...m, [a.id]: moved.geom }));
      onAreaMove?.(a, moved.geom).catch((e2) => {
        setAreaMoving((m) => {
          const next = { ...m };
          delete next[a.id];
          return next;
        });
        setErr(e2 instanceof Error ? e2.message : String((e2 as { message?: string })?.message ?? e2));
      });
      return;
    }
    if (gs.kind === "token") {
      if (gs.moved && drag) {
        void commit(gs.t, drag.at);
        setDrag(null);
      } else pick(picked === gs.t.id ? null : gs.t); // a tap picks the token (then tap a square to move it)
    } else if (gs.kind === "pan" && !gs.moved) {
      // (the box holds the pointer, so the token tapped was noted when the tap began)
      if (gs.tok) return pick(picked === gs.tok.id ? null : gs.tok);
      const sq = squareAt(e.clientX, e.clientY);
      if (pickedToken && canMove(pickedToken) && sq) {
        void commit(pickedToken, sq);
        setHover(null);
      } else (pick(null), pickArea(null));
    }
  };

  const onWheel = (e: React.WheelEvent) => {
    const l = local(e.clientX, e.clientY);
    zoomAt(Math.exp(-e.deltaY * 0.0015), l.x, l.y);
  };
  // the page mustn't scroll while the wheel zooms the board
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const stop = (e: WheelEvent) => e.preventDefault();
    el.addEventListener("wheel", stop, { passive: false });
    return () => el.removeEventListener("wheel", stop);
  }, []);

  const onKey = (e: React.KeyboardEvent, t: Token) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === "Escape") return pick(null);
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      return pick(picked === t.id ? null : t);
    }
    if (!d || !canMove(t)) return;
    e.preventDefault();
    const p = posOf(t);
    void commit({ ...t, ...p }, { x: p.x + d[0], y: p.y + d[1] });
  };

  // the route of the token being moved: dragged, or picked with the mouse over a square
  const preview = (() => {
    const t = drag ? onMap.find((x) => x.id === drag.id) : pickedToken && hover && canMove(pickedToken) ? pickedToken : null;
    if (!t) return null;
    const to = drag ? drag.at : hover!;
    const r = routeFor(t, to);
    return { t, to, r };
  })();
  const mine = me ? onMap.find((t) => t.kind === "player" && t.member_id === me) : undefined;
  const inv = 1 / view.s;
  // players: a token entirely under the fog isn't shown (their own always is)
  // players with sight on: what none of their tokens sees is dark, and the tokens there aren't drawn
  const sight = useSight(map, onMap, walls, me ?? undefined, isHost, edges);
  const unseen = useMemo(() => (sight ? unseenOf(sight, map.w, map.h) : null), [sight, map.w, map.h]);
  const seen = (t: Token) =>
    isHost || (!!me && t.member_id === me) || ((!fogOn || !allFogged(fog, map.w, posOf(t), sizeSquares(t.size))) && tokenSeen(sight, map.w, t, posOf(t)));

  return (
    <div className="board">
      <div className="board-tools" role="toolbar" aria-label="Board">
        <button type="button" className="btn mini" onClick={() => zoomAt(1.25, (box.current?.clientWidth ?? 0) / 2, (box.current?.clientHeight ?? 0) / 2)} aria-label="Zoom in" title="Zoom in">
          +
        </button>
        <button type="button" className="btn mini" onClick={() => zoomAt(0.8, (box.current?.clientWidth ?? 0) / 2, (box.current?.clientHeight ?? 0) / 2)} aria-label="Zoom out" title="Zoom out">
          −
        </button>
        <button type="button" className="btn mini" onClick={fit} title="See the whole map">
          Fit
        </button>
        {mine && (
          <button type="button" className="btn mini" onClick={() => centerOn(posOf(mine), sizeSquares(mine.size))}>
            Find me
          </button>
        )}
        <button type="button" className={`btn mini${ruler ? " on" : ""}`} aria-pressed={ruler} onClick={() => (setRuler((r) => !r), setRule(null))} title="Drag on the map to measure">
          Ruler
        </button>
        <button type="button" className={`btn mini${grid ? " on" : ""}`} aria-pressed={grid} onClick={() => setGrid((v) => !v)}>
          Grid
        </button>
        {tools}
      </div>
      <div ref={slot} className="board-panel-slot">
        {panel}
      </div>
      <div
        ref={box}
        className={`board-view${ruler || draw || fogTool || pen ? " measuring" : ""}`}
        // as tall as the map's shape needs, up to `height` (a wide map on a phone leaves no empty bands)
        style={{ aspectRatio: `${W} / ${H}`, maxHeight: height, minHeight: 240 }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => setHover(null)}
        onWheel={onWheel}
      >
        <div className="board-stage" style={{ width: W, height: H, transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`, ["--inv" as string]: inv, ["--sq" as string]: `${map.px}px` }}>
          <img className="board-pic" src={url} width={W} height={H} alt={map.name} draggable={false} onLoad={() => setLoaded(true)} onError={() => setErr("The map picture couldn't load. Check the connection.")} />
          {grid && <div className="board-grid" aria-hidden="true" />}
          <BoardAreas areas={mapAreas} px={map.px} w={map.w} h={map.h} inv={inv} picked={pickedArea} moved={areaDrag} drawing={drawing} drawColor={draw?.color ?? "red"} canPick={!!onAreaMove && !draw} />
          {/* the fog covers the map and its areas; tokens stay above it (players: hidden ones aren't drawn) */}
          {fogOn && <BoardFog bits={fog} w={map.w} h={map.h} px={map.px} solid={!isHost} />}
          {unseen && <BoardFog bits={unseen} w={map.w} h={map.h} px={map.px} solid={false} tone="unseen" />}
          {isHost && (onWalls || walls.some((x) => x !== 0)) && fogTool?.layer === "walls" && <BoardFog bits={walls} w={map.w} h={map.h} px={map.px} solid={false} tone="walls" />}
          {isHost && onWalls && <BoardEdges edges={edges} px={map.px} />}
          {(drawings.length > 0 || penLine) && <BoardDrawings drawings={drawings.filter((d) => d.map_id === map.id)} pending={penLine} penColor={pen?.color ?? "red"} px={map.px} w={W} h={H} inv={inv} />}
          {notes && notes.length > 0 && <BoardNotes notes={notes} px={map.px} inv={inv} />}
          {fogRect && fogTool && (
            <svg className={`board-route fog-rect ${fogTool.mode}`} width={W} height={H} aria-hidden="true">
              <rect
                x={Math.min(fogRect.a.x, fogRect.b.x) * map.px}
                y={Math.min(fogRect.a.y, fogRect.b.y) * map.px}
                width={(Math.abs(fogRect.a.x - fogRect.b.x) + 1) * map.px}
                height={(Math.abs(fogRect.a.y - fogRect.b.y) + 1) * map.px}
                style={{ strokeWidth: 2 * inv }}
              />
            </svg>
          )}
          {preview && (
            <svg className="board-route" width={W} height={H} aria-hidden="true">
              {preview.r && preview.r.path.length > 1 && (
                <polyline
                  points={preview.r.path.map((p) => `${(p.x + sizeSquares(preview.t.size) / 2) * map.px},${(p.y + sizeSquares(preview.t.size) / 2) * map.px}`).join(" ")}
                  style={{ strokeWidth: 3 * inv }}
                />
              )}
              <rect x={preview.to.x * map.px} y={preview.to.y * map.px} width={sizeSquares(preview.t.size) * map.px} height={sizeSquares(preview.t.size) * map.px} style={{ strokeWidth: 2 * inv }} />
            </svg>
          )}
          {rule && (
            <svg className="board-route ruler" width={W} height={H} aria-hidden="true">
              <line x1={(rule.a.x + 0.5) * map.px} y1={(rule.a.y + 0.5) * map.px} x2={(rule.b.x + 0.5) * map.px} y2={(rule.b.y + 0.5) * map.px} style={{ strokeWidth: 3 * inv }} />
            </svg>
          )}
          {onMap.filter(seen).map((t) => {
            const p = posOf(t);
            const n = sizeDrawn(t.size);
            const own = !!me && t.kind === "player" && t.member_id === me;
            const sz = n * map.px;
            return (
              <button
                key={t.id}
                type="button"
                data-token={t.id}
                className={`token ${t.kind}${own ? " own" : ""}${picked === t.id ? " picked" : ""}${t.hidden ? " hidden-tok" : ""}${canMove(t) ? " movable" : ""}${drag?.id === t.id ? " dragging" : ""}${turn === t.id ? " turn" : ""}${t.down ? " down" : ""}`}
                style={{ left: p.x * map.px + (n < 1 ? map.px * 0.25 : 0), top: p.y * map.px + (n < 1 ? map.px * 0.25 : 0), width: sz, height: sz, ["--hit" as string]: `${Math.max(sz, MIN_HIT * inv)}px` }}
                aria-label={`${t.name || "Token"}${own ? " (you)" : ""}${t.hidden ? ", hidden from players" : ""}${turn === t.id ? ", their turn" : ""}${t.down ? ", down" : ""}${hp?.[t.id] ? `, ${hp[t.id].cur} of ${hp[t.id].max} hit points` : ""}`}
                aria-pressed={picked === t.id}
                title={t.name}
                onKeyDown={(e) => onKey(e, t)}
              >
                {t.picture ? <img src={t.picture} alt="" draggable={false} /> : <span className="token-ini" style={{ fontSize: Math.max(10, sz * 0.36) }}>{initials(t.name)}</span>}
                {hp?.[t.id] && hp[t.id].max > 0 && <HpRing cur={hp[t.id].cur} max={hp[t.id].max} inv={inv} />}
              </button>
            );
          })}
          {(preview || rule || note) && (
            <span
              className="board-feet"
              style={(() => {
                const at = preview ? preview.to : rule ? rule.b : note!.at;
                return { left: (at.x + 0.5) * map.px, top: at.y * map.px, transform: `translate(-50%, calc(-100% - 6px)) scale(${inv})`, transformOrigin: "50% 100%" };
              })()}
              role="status"
            >
              {preview ? (preview.r ? `${preview.r.feet} ft` : "Can't reach") : rule ? `${rulerFeet(rule.a, rule.b)} ft` : note!.text}
            </span>
          )}
        </div>
        {!loaded && !err && <p className="board-wait">Loading the map…</p>}
      </div>
      {err && (
        <p className="err board-err" role="alert">
          {err}
        </p>
      )}
      {pickedToken && canMove(pickedToken) && !drag && (
        <p className="board-hint muted">
          {pickedToken.name || "Token"} picked · tap or click a square to move it there, or use the arrow keys.
        </p>
      )}
    </div>
  );
}

/** The DM's hit-point ring round a monster's token: green, then gold below half, red below a quarter. */
function HpRing({ cur, max, inv }: { cur: number; max: number; inv: number }) {
  const f = Math.max(0, Math.min(1, cur / max));
  const color = f > 0.5 ? "#6fbf73" : f > 0.25 ? "#e0a83a" : "#e5555f";
  return <span className="token-hp" style={{ background: `conic-gradient(${color} ${f * 360}deg, rgba(0, 0, 0, 0.55) 0)`, ["--ring" as string]: `${4 * inv}px` }} aria-hidden="true" />;
}
