// The easter eggs' song (docs/easter-eggs.md): one file for everyone, only the admin changes it. It lives in the private
// bucket `egg-song` (migration 20261225_egg_song.sql); its name carries the start second, so no table is needed:
// "<when>_<tenths of a second>_<file name>". Until the migration has run, or without a file, there's just no song.
import { supabase } from "../cloud";

const BUCKET = "egg-song";
export const SONG_MAX_MB = 20;

export interface Song {
  path: string;
  name: string;
  /** Second it starts at. */
  from: number;
}

const tenths = (from: number) => Math.max(0, Math.round((Number.isFinite(from) ? from : 0) * 10));
/** Storage only takes plain letters in names: a Greek title becomes "song". */
export function songPath(file: string, from: number, now = Date.now()): string {
  const dot = file.lastIndexOf(".");
  const clean = (s: string) => s.normalize("NFKD").replace(/[^A-Za-z0-9 -]/g, "").trim().replace(/ +/g, "-").slice(0, 60);
  return `${now}_${tenths(from)}_${clean(dot > 0 ? file.slice(0, dot) : file) || "song"}.${(dot > 0 && clean(file.slice(dot + 1))) || "mp3"}`;
}
export function readSong(path: string): Song | null {
  const m = path.match(/^\d+_(\d+)_(.+)$/);
  return m ? { path, name: m[2], from: Number(m[1]) / 10 } : null;
}

const files = async () => {
  const { data, error } = await supabase.storage.from(BUCKET).list("", { limit: 100, sortBy: { column: "name", order: "desc" } });
  if (error) throw error;
  return (data ?? []).map((f) => f.name);
};
/** The newest one: the names start with the time. */
export const currentSong = async (): Promise<Song | null> => (await files()).map(readSong).find(Boolean) ?? null;

export async function uploadSong(file: File, from: number): Promise<Song> {
  const path = songPath(file.name, from), old = await files();
  // the name changes with every upload, so a browser may keep the file for good
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || "audio/mpeg", cacheControl: "31536000" });
  if (error) throw error;
  await removeSongs(old);
  forget();
  return readSong(path)!;
}
export async function moveSongStart(song: Song, from: number): Promise<Song> {
  const path = song.path.replace(/^(\d+)_\d+_/, `$1_${tenths(from)}_`);
  if (path === song.path) return song;
  const { error } = await supabase.storage.from(BUCKET).move(song.path, path);
  if (error) throw error;
  forget();
  return readSong(path)!;
}
export async function removeSongs(paths?: string[]): Promise<void> {
  const all = paths ?? (await files());
  if (all.length) {
    const { error } = await supabase.storage.from(BUCKET).remove(all);
    if (error) throw error;
  }
  forget();
}

// ---- the file itself, fetched once a page
let ready: Promise<{ url: string; from: number } | null> | null = null;
function forget() {
  void ready?.then((s) => s && URL.revokeObjectURL(s.url));
  ready = null;
}
export function loadSong() {
  ready ??= (async () => {
    const song = await currentSong();
    if (!song) return null;
    const { data, error } = await supabase.storage.from(BUCKET).download(song.path);
    if (error) throw error;
    return { url: URL.createObjectURL(data), from: song.from };
  })().catch(() => {
    ready = null; // offline, or the bucket isn't there yet: ask again next time
    return null;
  });
  return ready;
}
