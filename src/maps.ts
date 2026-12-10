// Workshop maps (map builder beta): table `maps` + the painted ground in the private `maps` bucket
// (migration 20261202_maps.sql). The builder itself is the page in public/map-builder/ (source
// scripts/mapicons/builder.html), shown in a frame by components/Workshop.tsx; it hands every change
// to the app with postMessage (see MapEditor).
import { supabase } from "./cloud";

/** What the builder saves (its `serialise()` without the ground picture). */
export interface MapData {
  v: number;
  name?: string;
  /** Size in 5 ft units. */
  w: number;
  h: number;
  /** Feet per grid square. */
  grid?: number;
  items?: unknown[];
  paths?: unknown[];
}

export interface MapRow {
  id: string;
  kind: "battle" | "world";
  name: string;
  thumb: string | null;
  /** Storage path of the painted ground, or null before the first save. */
  terrain: string | null;
  /** Size in feet, for the list (from data.w / data.h). */
  ft: [number, number] | null;
  items: number;
  created: number;
  updated: number;
}

const LIST_COLS = "id, kind, name, thumb, terrain, created_at, updated_at, w:data->w, h:data->h, n:data->items";

interface Raw {
  id: string;
  kind: "battle" | "world";
  name: string;
  thumb: string | null;
  terrain: string | null;
  created_at: string;
  updated_at: string;
  w?: number | null;
  h?: number | null;
  n?: unknown[] | null;
}

const toRow = (r: Raw): MapRow => ({
  id: r.id,
  kind: r.kind,
  name: r.name,
  thumb: r.thumb,
  terrain: r.terrain,
  ft: typeof r.w === "number" && typeof r.h === "number" ? [r.w * 5, r.h * 5] : null,
  items: Array.isArray(r.n) ? r.n.length : 0,
  created: Date.parse(r.created_at),
  updated: Date.parse(r.updated_at),
});

/** True when the error means the `maps` table (or bucket) hasn't been made yet. */
// Supabase hands back plain objects with a message, not Error instances: read the message either way.
export const missingTable = (e: unknown) =>
  /schema cache|does not exist|bucket not found/i.test(e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e));

export async function listMaps(): Promise<MapRow[]> {
  const { data, error } = await supabase.from("maps").select(LIST_COLS).order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as unknown as Raw[]).map(toRow);
}

/** One map's data and its ground picture (null when it has none yet). */
export async function loadMap(id: string): Promise<{ row: MapRow; data: MapData; terrain: Blob | null }> {
  const { data, error } = await supabase.from("maps").select(`${LIST_COLS}, data`).eq("id", id).single();
  if (error) throw new Error(error.message);
  const raw = data as unknown as Raw & { data: MapData };
  const row = toRow(raw);
  let terrain: Blob | null = null;
  if (row.terrain) {
    const t = await supabase.storage.from("maps").download(row.terrain);
    if (t.error) throw new Error(`The map's ground couldn't be loaded: ${t.error.message}`);
    terrain = t.data;
  }
  return { row, data: raw.data, terrain };
}

/** A DM note pinned on a map in the builder (x, y in feet). Only the map's owner can read them. */
export interface MapNote {
  id: number;
  x: number;
  y: number;
  text: string;
}

/** The notes on one of your Workshop maps ([] when it has none, or isn't yours). */
export async function loadNotes(id: string): Promise<MapNote[]> {
  const { data, error } = await supabase.from("maps").select("notes:data->notes").eq("id", id).maybeSingle();
  if (error || !data) return [];
  const raw = (data as { notes?: unknown }).notes;
  return Array.isArray(raw) ? (raw as MapNote[]).filter((n) => n && Number.isFinite(n.x) && Number.isFinite(n.y)).map((n) => ({ id: +n.id, x: +n.x, y: +n.y, text: String(n.text ?? "") })) : [];
}

const ext = (b: Blob) => (b.type === "image/jpeg" ? "jpg" : b.type === "image/png" ? "png" : "webp");

/**
 * Saves a map: makes the row on the first save (no `id`), uploads the ground picture when it changed,
 * then writes the data. Returns the row's id.
 */
export async function saveMap(m: { id?: string; userId: string; data: MapData; thumb?: string | null; terrain?: Blob | null; oldTerrain?: string | null }): Promise<{ id: string; terrain: string | null }> {
  const name = (m.data.name || "").trim().slice(0, 120) || "Untitled map";
  let id = m.id;
  if (!id) {
    const ins = await supabase.from("maps").insert({ name, data: m.data, thumb: m.thumb ?? null }).select("id").single();
    if (ins.error) throw new Error(ins.error.message);
    id = (ins.data as { id: string }).id;
  }
  let terrain = m.oldTerrain ?? null;
  if (m.terrain) {
    const path = `${m.userId}/${id}.${ext(m.terrain)}`;
    const up = await supabase.storage.from("maps").upload(path, m.terrain, { upsert: true, contentType: m.terrain.type || "image/webp", cacheControl: "0" });
    if (up.error) throw new Error(`The ground picture couldn't be saved: ${up.error.message}`);
    if (terrain && terrain !== path) await supabase.storage.from("maps").remove([terrain]);
    terrain = path;
  }
  const patch: Record<string, unknown> = { name, data: m.data, terrain, updated_at: new Date().toISOString() };
  if (m.thumb !== undefined) patch.thumb = m.thumb;
  const { error } = await supabase.from("maps").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
  return { id, terrain };
}

export async function deleteMap(row: Pick<MapRow, "id" | "terrain">): Promise<void> {
  const { error } = await supabase.from("maps").delete().eq("id", row.id);
  if (error) throw new Error(error.message);
  if (row.terrain) await supabase.storage.from("maps").remove([row.terrain]);
}

/** A copy of a map (data, preview and ground picture) named "… (copy)". */
export async function duplicateMap(row: MapRow, userId: string): Promise<void> {
  const { data, terrain } = await loadMap(row.id);
  const copy = { ...data, name: `${row.name} (copy)`.slice(0, 120) };
  await saveMap({ userId, data: copy, thumb: row.thumb, terrain });
}

/** Rough size label: "150 × 100 ft". */
export const sizeLabel = (ft: [number, number] | null) => (ft ? `${ft[0].toLocaleString()} × ${ft[1].toLocaleString()} ft` : "");
