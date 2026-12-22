// Maps in sessions (docs/maps-in-sessions.md): the live board's data. Tables session_maps / session_boards /
// session_tokens and the private bucket session-maps (migration 20261210_session_maps.sql). Players read only the
// tokens that aren't hidden (row rules) and move their own through move_my_token(); the host writes everything.
// Live: Supabase Realtime (table changes + a broadcast for tokens being dragged), with polling when it can't connect.
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "./cloud";
import { sizeSquares, type AreaGeom } from "./grid";
import { missingTable } from "./maps";
import { sessionError } from "./sessions";
import type { Lighting } from "./vision";
import { loadDrawings, type Drawing } from "./boardDrawings";
import { workshopWalls, type WorkshopItem } from "./workshopWalls";

export interface SessionMap {
  id: string;
  session_id: string;
  /** The Workshop map it was drawn from (null once that map is deleted). */
  source_id: string | null;
  name: string;
  /** Storage path of its picture in the session-maps bucket. */
  picture: string | null;
  /** Size in 5 ft squares. */
  w: number;
  h: number;
  /** Picture pixels per square. */
  px: number;
  start_hidden: boolean;
  fog: string;
  difficult: string;
  blocked: string;
  /** When the Workshop map last changed at the time the picture was drawn. */
  source_updated_at: string | null;
  updated_at: string;
  // missing before migration 20261210_board_extras.sql:
  /** Bright, dim or dark (src/vision.ts). */
  lighting?: Lighting;
  /** Players see only what their tokens see (walls = the blocking squares). */
  vision?: boolean;
  /** Shown to players beside the main map (the party split up). */
  shown?: boolean;
  /** Thin walls from the Workshop map (packed edges, src/edges.ts); missing before 20261211_board_walls.sql. */
  walls?: string;
}

export type TokenKind = "player" | "monster" | "other";
export interface Token {
  id: string;
  session_id: string;
  map_id: string;
  kind: TokenKind;
  member_id: string | null;
  fighter: string | null;
  name: string;
  picture: string | null;
  size: string;
  /** Top-left square. */
  x: number;
  y: number;
  hidden: boolean;
  /** Down in the fight (greyed): set from the DM's combat tracker. Missing before migration 20261210_board_turns.sql. */
  down?: boolean;
  /** The bright radius of the light it carries, feet; darkvision, feet (both missing before 20261210_board_extras.sql). */
  light?: number | null;
  sight?: number | null;
  updated_at: string;
}

/** An area the DM marked (a spell's cloud, a wall of fire, a trap): what it means is up to the DM. */
export interface Area {
  id: string;
  session_id: string;
  map_id: string;
  geom: AreaGeom;
  color: string;
  label: string;
  /** Moving through it costs double. */
  difficult: boolean;
  /** Only the DM sees it. */
  hidden: boolean;
  /** Who marked it: players change only their own (missing before 20261210_board_extras.sql). */
  created_by?: string | null;
  updated_at: string;
}

/** The colours an area can have (picked by name, drawn the same in Dark and Light: they sit on the map picture). */
export const AREA_COLORS: { id: string; name: string; hex: string }[] = [
  { id: "red", name: "Fire red", hex: "#e2483c" },
  { id: "gold", name: "Gold", hex: "#e8b230" },
  { id: "green", name: "Green", hex: "#4cbf5a" },
  { id: "blue", name: "Blue", hex: "#3d8fe0" },
  { id: "purple", name: "Purple", hex: "#a160e0" },
  { id: "grey", name: "Grey", hex: "#b8b2a8" },
];
export const areaHex = (c: string) => AREA_COLORS.find((x) => x.id === c)?.hex ?? AREA_COLORS[0].hex;

export interface BoardState {
  maps: SessionMap[];
  /** The map on the board for players (null: none). */
  shown: string | null;
  tokens: Token[];
  /** null: the areas table isn't there yet (migration 20261210_session_areas.sql). */
  areas: Area[] | null;
  /** The token whose turn it is in the DM's fight (it glows). */
  turn: string | null;
  /** Lines drawn during play; null: the table isn't there yet (migration 20261210_board_extras.sql). */
  drawings: Drawing[] | null;
}

// "*": later migrations add columns; without them they're simply missing
const MAP_COLS = "*";
const TOKEN_COLS = "*";
const AREA_COLS = "*";

/** The session's areas, or null when their table hasn't been made yet. */
export async function loadAreas(sessionId: string): Promise<Area[] | null> {
  const { data, error } = await supabase.from("session_areas").select(AREA_COLS).eq("session_id", sessionId);
  if (error) {
    if (missingTable(error)) return null;
    throw error;
  }
  return (data ?? []) as Area[];
}

export async function addArea(a: Omit<Area, "id" | "updated_at" | "created_by">): Promise<Area> {
  const { data, error } = await supabase.from("session_areas").insert(a).select(AREA_COLS).single();
  if (error) throw error;
  return data as Area;
}

export async function updateArea(id: string, patch: Partial<Pick<Area, "geom" | "color" | "label" | "difficult" | "hidden">>): Promise<void> {
  const { error } = await supabase.from("session_areas").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

export async function removeArea(id: string): Promise<void> {
  const { error } = await supabase.from("session_areas").delete().eq("id", id);
  if (error) throw error;
}

/** Everything on a session's board, or null when the database update for maps hasn't been run. */
export async function loadBoard(sessionId: string): Promise<BoardState | null> {
  const [maps, board, tokens, areas, drawings] = await Promise.all([
    supabase.from("session_maps").select(MAP_COLS).eq("session_id", sessionId).order("created_at"),
    // "*": the turn / down columns come with a later migration; without it they're simply missing
    supabase.from("session_boards").select("*").eq("session_id", sessionId).maybeSingle(),
    supabase.from("session_tokens").select("*").eq("session_id", sessionId),
    loadAreas(sessionId),
    loadDrawings(sessionId),
  ]);
  for (const r of [maps, board, tokens]) {
    if (r.error) {
      if (missingTable(r.error)) return null;
      throw r.error;
    }
  }
  const b = board.data as { map_id: string | null; turn?: string | null } | null;
  return { maps: (maps.data ?? []) as SessionMap[], shown: b?.map_id ?? null, tokens: (tokens.data ?? []) as Token[], areas, turn: b?.turn ?? null, drawings };
}

const urls = new Map<string, { url: string; until: number }>();
/** A short-lived link to a map picture (private bucket), kept for most of its hour. */
export async function pictureUrl(path: string): Promise<string> {
  const hit = urls.get(path);
  if (hit && hit.until > Date.now()) return hit.url;
  const { data, error } = await supabase.storage.from("session-maps").createSignedUrl(path, 3600);
  if (error || !data) throw error ?? new Error("No picture");
  urls.set(path, { url: data.signedUrl, until: Date.now() + 50 * 60_000 });
  return data.signedUrl;
}

const ext = (b: Blob) => (b.type === "image/jpeg" ? "jpg" : b.type === "image/png" ? "png" : "webp");

/** A Workshop map's picture, made by the builder (boardPicture.ts), uploaded for the session. */
export interface Picture {
  blob: Blob;
  w: number;
  h: number;
  px: number;
  /** The Workshop map's walls (packed edges, workshopWalls.ts). */
  walls?: string;
}

/** Postgres / PostgREST: no such column (a migration not run yet). */
const missingCol = (e: { code?: string } | null) => e?.code === "42703" || e?.code === "PGRST204";

/** A map added before the Workshop's walls were carried over: fills them in once from its Workshop map (the DM's page). */
export async function backfillWalls(m: SessionMap): Promise<void> {
  if (m.walls !== "" || !m.source_id) return;
  const { data } = await supabase.from("maps").select("data").eq("id", m.source_id).maybeSingle();
  const items = (data?.data as { items?: WorkshopItem[] } | undefined)?.items;
  const walls = workshopWalls(items, m.w, m.h);
  if (walls) await saveWalls(m.id, walls);
}

/** Saves a map's Workshop walls; quietly does nothing before migration 20261211_board_walls.sql. */
async function saveWalls(mapId: string, walls: string | undefined): Promise<void> {
  if (walls === undefined) return;
  const { error } = await supabase.from("session_maps").update({ walls }).eq("id", mapId);
  if (error && !missingCol(error)) throw error;
}

/** Add a Workshop map to the session's maps. */
export async function addSessionMap(sessionId: string, source: { id: string; name: string; updated: number }, pic: Picture): Promise<SessionMap> {
  const id = crypto.randomUUID();
  const path = `${sessionId}/${id}.${ext(pic.blob)}`;
  const up = await supabase.storage.from("session-maps").upload(path, pic.blob, { contentType: pic.blob.type, upsert: true });
  if (up.error) throw up.error;
  const { data, error } = await supabase
    .from("session_maps")
    .insert({ id, session_id: sessionId, source_id: source.id, name: source.name.slice(0, 120) || "Map", picture: path, w: pic.w, h: pic.h, px: pic.px, source_updated_at: new Date(source.updated).toISOString() })
    .select(MAP_COLS)
    .single();
  if (error) {
    await supabase.storage.from("session-maps").remove([path]);
    throw error;
  }
  if (pic.walls) {
    await saveWalls(id, pic.walls);
    return { ...(data as SessionMap), walls: pic.walls };
  }
  return data as SessionMap;
}

/** A newer picture of the same Workshop map (it changed since). Tokens off the new edge move back onto it. */
export async function updateSessionMap(m: SessionMap, source: { name: string; updated: number }, pic: Picture): Promise<void> {
  const path = `${m.session_id}/${m.id}-${Date.now().toString(36)}.${ext(pic.blob)}`;
  const up = await supabase.storage.from("session-maps").upload(path, pic.blob, { contentType: pic.blob.type });
  if (up.error) throw up.error;
  const { error } = await supabase
    .from("session_maps")
    .update({ name: source.name.slice(0, 120) || m.name, picture: path, w: pic.w, h: pic.h, px: pic.px, source_updated_at: new Date(source.updated).toISOString(), updated_at: new Date().toISOString() })
    .eq("id", m.id);
  if (error) throw error;
  // the Workshop's walls follow its changes (the DM's painted ones, `blocked`, are left as they are)
  await saveWalls(m.id, pic.walls ?? "");
  if (m.picture) await supabase.storage.from("session-maps").remove([m.picture]);
  if (pic.w < m.w || pic.h < m.h) {
    const { data } = await supabase.from("session_tokens").select("id, x, y, size").eq("map_id", m.id);
    for (const t of (data ?? []) as Pick<Token, "id" | "x" | "y" | "size">[]) {
      const x = Math.min(t.x, pic.w - 1), y = Math.min(t.y, pic.h - 1);
      if (x !== t.x || y !== t.y) await supabase.from("session_tokens").update({ x, y }).eq("id", t.id);
    }
  }
}

export async function removeSessionMap(m: SessionMap): Promise<void> {
  const { error } = await supabase.from("session_maps").delete().eq("id", m.id);
  if (error) throw error;
  if (m.picture) await supabase.storage.from("session-maps").remove([m.picture]);
}

/** Save a map's fog (packed bits, 1 = hidden from players) and whether it started hidden. */
export async function saveFog(mapId: string, fog: string, startHidden?: boolean): Promise<void> {
  const { error } = await supabase
    .from("session_maps")
    .update({ fog, ...(startHidden === undefined ? {} : { start_hidden: startHidden }), updated_at: new Date().toISOString() })
    .eq("id", mapId);
  if (error) throw error;
}

/** Walls (packed blocking squares), lighting, sight and "also shown" for one map. */
export async function updateMapBoard(mapId: string, patch: Partial<Pick<SessionMap, "blocked" | "lighting" | "vision" | "shown">>): Promise<void> {
  const { error } = await supabase.from("session_maps").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", mapId);
  if (error) throw error;
}

/** Put a map on the board for the players, or take the board away (null). */
export async function showMap(sessionId: string, mapId: string | null): Promise<void> {
  const { error } = await supabase.from("session_boards").upsert({ session_id: sessionId, map_id: mapId, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function addTokens(rows: Omit<Token, "id" | "updated_at">[]): Promise<Token[]> {
  if (!rows.length) return [];
  const { data, error } = await supabase.from("session_tokens").insert(rows).select(TOKEN_COLS);
  if (error) throw error;
  return (data ?? []) as Token[];
}

/** The host changes any token. */
export async function updateToken(id: string, patch: Partial<Pick<Token, "x" | "y" | "hidden" | "name" | "size" | "picture" | "fighter" | "down" | "light" | "sight">>): Promise<void> {
  const { error } = await supabase.from("session_tokens").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

export async function removeToken(id: string): Promise<void> {
  const { error } = await supabase.from("session_tokens").delete().eq("id", id);
  if (error) throw error;
}

/** A player moves their own token (the database checks it's theirs and on the map). */
export async function moveMyToken(id: string, x: number, y: number): Promise<void> {
  const { error } = await supabase.rpc("move_my_token", { tid: id, nx: x, ny: y });
  if (error) throw error;
}

export const boardError = sessionError;

/** What arrives live. `drag`: a token sliding (not saved); `gone`: a token or area the DM hid or removed. */
export type BoardEvent =
  | { type: "change" }
  | { type: "token"; token: Token }
  | { type: "token-removed"; id: string }
  | { type: "area"; area: Area }
  | { type: "area-removed"; id: string }
  | { type: "drag"; id: string; x: number; y: number; by: string }
  | { type: "gone"; id: string };

export interface BoardLive {
  /** Tell the others a visible token is being dragged (never a hidden one: broadcasts skip the row rules). */
  drag(id: string, x: number, y: number): void;
  /** Tell players a token or area was hidden or removed, so it disappears for them at once. */
  gone(id: string): void;
  stop(): void;
}

/**
 * Follow a session's board live. `onEvent` gets each change; when Realtime can't connect, `poll` runs every few
 * seconds instead (and once on reconnect, to catch up).
 */
export function followBoard(sessionId: string, me: string, onEvent: (e: BoardEvent) => void, poll: () => void, withAreas: boolean, withDrawings = false): BoardLive {
  let channel: RealtimeChannel | null = null;
  let live = false;
  let stopped = false;
  // Without a live link: read every 4 s. With one: still every 30 s, in case it went quiet without saying so.
  let ticks = 0;
  const timer = window.setInterval(() => {
    ticks++;
    if (!stopped && document.visibilityState === "visible" && (!live || ticks % 8 === 0)) poll();
  }, 4000);
  const filter = `session_id=eq.${sessionId}`;
  channel = supabase
    .channel(`board:${sessionId}`, { config: { broadcast: { self: false } } })
    .on("postgres_changes", { event: "*", schema: "public", table: "session_tokens", filter }, (p) => {
      if (p.eventType === "DELETE") onEvent({ type: "token-removed", id: (p.old as { id: string }).id });
      else onEvent({ type: "token", token: p.new as Token });
    });
  // only when the areas table exists: a listener on a missing table silences the whole channel's table changes
  if (withAreas)
    channel.on("postgres_changes", { event: "*", schema: "public", table: "session_areas", filter }, (p) => {
      if (p.eventType === "DELETE") onEvent({ type: "area-removed", id: (p.old as { id: string }).id });
      else onEvent({ type: "area", area: p.new as Area });
    });
  if (withDrawings) channel.on("postgres_changes", { event: "*", schema: "public", table: "session_drawings", filter }, () => onEvent({ type: "change" }));
  channel
    .on("postgres_changes", { event: "*", schema: "public", table: "session_maps", filter }, () => onEvent({ type: "change" }))
    .on("postgres_changes", { event: "*", schema: "public", table: "session_boards", filter }, () => onEvent({ type: "change" }))
    .on("broadcast", { event: "drag" }, ({ payload }) => {
      const d = payload as { id: string; x: number; y: number; by: string };
      if (d.by !== me) onEvent({ type: "drag", ...d });
    })
    .on("broadcast", { event: "gone" }, ({ payload }) => onEvent({ type: "gone", id: (payload as { id: string }).id }))
    .subscribe((status) => {
      const was = live;
      live = status === "SUBSCRIBED";
      if (live && !was) poll(); // catch up on anything missed while away
    });
  let lastDrag = 0;
  return {
    drag(id, x, y) {
      const now = Date.now();
      if (!live || now - lastDrag < 60) return;
      lastDrag = now;
      void channel?.send({ type: "broadcast", event: "drag", payload: { id, x, y, by: me } });
    },
    gone(id) {
      if (live) void channel?.send({ type: "broadcast", event: "gone", payload: { id } });
    },
    stop() {
      stopped = true;
      window.clearInterval(timer);
      if (channel) void supabase.removeChannel(channel);
      channel = null;
    },
  };
}

/** Free squares for new tokens, row by row from the top-left, skipping squares already filled. */
export function freeSquares(w: number, h: number, taken: { x: number; y: number; size?: string }[], count: number, near = { x: 1, y: 1 }): { x: number; y: number }[] {
  const used = new Set<number>();
  for (const t of taken) {
    const n = sizeSquares(t.size);
    for (let dy = 0; dy < n; dy++) for (let dx = 0; dx < n; dx++) used.add((t.y + dy) * w + t.x + dx);
  }
  const out: { x: number; y: number }[] = [];
  for (let r = 0; out.length < count && r < Math.max(w, h); r++)
    for (let y = near.y - r; y <= near.y + r && out.length < count; y++)
      for (let x = near.x - r; x <= near.x + r && out.length < count; x++) {
        if (Math.max(Math.abs(x - near.x), Math.abs(y - near.y)) !== r || x < 0 || y < 0 || x >= w || y >= h) continue;
        const i = y * w + x;
        if (!used.has(i)) {
          used.add(i);
          out.push({ x, y });
        }
      }
  return out;
}

/**
 * Copy the DM's fight onto the board (whose turn it is, which monsters are down), so players see it too. Called after
 * every save of the combat tracker. Tokens are matched to fighters by the fighter id, or for monsters put on the map
 * before the fight began, by name ("Goblin 2"), which then links them. Nothing to do without a board or tokens.
 * `fight`: null when the fight ended (no turn any more).
 */
export async function syncFight(
  sessionId: string,
  fight: { started: boolean; turnId: string | null; fighters: { id: string; kind: string; name: string; down: boolean }[] } | null,
): Promise<void> {
  const [{ data: board }, { data: rows, error }] = await Promise.all([
    supabase.from("session_boards").select("*").eq("session_id", sessionId).maybeSingle(),
    supabase.from("session_tokens").select("*").eq("session_id", sessionId),
  ]);
  if (error || !board || !rows?.length) return;
  const b = board as { map_id: string | null; turn?: string | null };
  if (!("turn" in b)) return; // the columns for fights aren't there yet (migration 20261210_board_turns.sql)
  const tokens = (rows as Token[]).filter((t) => t.map_id === b.map_id);
  const byFighter = new Map<string, Token>();
  for (const f of fight?.fighters ?? []) {
    const t =
      f.kind === "player"
        ? tokens.find((x) => x.kind === "player" && x.member_id === f.id)
        : tokens.find((x) => x.fighter === f.id) ?? tokens.find((x) => x.kind !== "player" && !x.fighter && x.name === f.name);
    if (!t) continue;
    byFighter.set(f.id, t);
    const patch: { fighter?: string; down?: boolean } = {};
    if (f.kind !== "player" && t.fighter !== f.id) patch.fighter = f.id;
    if (!!t.down !== f.down) patch.down = f.down;
    if (Object.keys(patch).length) {
      await updateToken(t.id, patch);
      t.fighter = patch.fighter ?? t.fighter;
    }
  }
  const turn = fight?.started && fight.turnId ? byFighter.get(fight.turnId)?.id ?? null : null;
  if ((b.turn ?? null) !== turn) await supabase.from("session_boards").update({ turn, updated_at: new Date().toISOString() }).eq("session_id", sessionId);
}
