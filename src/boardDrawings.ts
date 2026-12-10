// Maps in sessions: lines drawn on the board during play (an arrow to "go here", a circle round a door). Everyone
// draws; players remove their own lines, the DM any. Table session_drawings (migration 20261210_board_extras.sql).
import { supabase } from "./cloud";
import { missingTable } from "./maps";

export interface Drawing {
  id: string;
  session_id: string;
  map_id: string;
  created_by: string;
  /** [[x, y], …] in squares. */
  points: [number, number][];
  color: string;
  created_at: string;
}

/** The session's drawings, or null when their table hasn't been made yet. */
export async function loadDrawings(sessionId: string): Promise<Drawing[] | null> {
  const { data, error } = await supabase.from("session_drawings").select("*").eq("session_id", sessionId).order("created_at");
  if (error) {
    if (missingTable(error)) return null;
    throw error;
  }
  return (data ?? []) as Drawing[];
}

/** Points rounded to a tenth of a square and thinned (a line keeps at most ~600 points). */
export function tidyLine(pts: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (const [x, y] of pts) {
    const p: [number, number] = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
    const last = out[out.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= 0.15) out.push(p);
  }
  const step = Math.ceil(out.length / 600);
  return step > 1 ? out.filter((_, i) => i % step === 0 || i === out.length - 1) : out;
}

export async function addDrawing(d: { session_id: string; map_id: string; points: [number, number][]; color: string }): Promise<Drawing> {
  const { data, error } = await supabase.from("session_drawings").insert(d).select("*").single();
  if (error) throw error;
  return data as Drawing;
}

/** Remove drawings on a map: only `by`'s (a player's own), or all of them (the DM). */
export async function clearDrawings(mapId: string, by?: string): Promise<void> {
  let q = supabase.from("session_drawings").delete().eq("map_id", mapId);
  if (by) q = q.eq("created_by", by);
  const { error } = await q;
  if (error) throw error;
}
