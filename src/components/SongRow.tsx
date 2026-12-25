// Settings → Account, only for the admin (user, 2026-12-25): the song of the easter eggs (src/eggs/, docs/easter-eggs.md).
import { useEffect, useRef, useState } from "react";
import { currentSong, loadSong, moveSongStart, removeSongs, SONG_MAX_MB, uploadSong, type Song } from "../eggs/song";

export function SongRow() {
  const [song, setSong] = useState<Song | null>(null);
  const [from, setFrom] = useState("0");
  const [busy, setBusy] = useState(true);
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const [playing, setPlaying] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  const show = (s: Song | null) => {
    setSong(s);
    setFrom(String(s?.from ?? 0));
  };
  const work = async (job: () => Promise<Song | null>, done?: string) => {
    setBusy(true);
    setSaid(null);
    quiet();
    try {
      show(await job());
      if (done) setSaid({ ok: true, text: done });
    } catch (e) {
      setSaid({ ok: false, text: `That didn't work: ${(e as Error)?.message ?? e}` });
    } finally {
      setBusy(false);
    }
  };
  const quiet = () => {
    audio.current?.pause();
    audio.current = null;
    setPlaying(false);
  };
  useEffect(() => {
    void work(currentSong);
    return () => audio.current?.pause();
    // once, when the row appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const second = Math.max(0, Number(from.replace(",", ".")) || 0);
  const choose = (f: File | undefined) => {
    if (!f) return;
    if (f.size > SONG_MAX_MB * 1024 * 1024) return setSaid({ ok: false, text: `The file is too big: ${SONG_MAX_MB} MB at most.` });
    void work(() => uploadSong(f, second), "Song saved.");
  };
  const listen = async () => {
    if (playing) return quiet();
    const file = await loadSong();
    if (!file) return setSaid({ ok: false, text: "The song couldn't be loaded." });
    const a = (audio.current = new Audio(file.url));
    a.currentTime = second;
    a.onended = quiet;
    setPlaying(true);
    a.play().catch(quiet);
  };

  return (
    <div className="set-row column">
      <div className="set-text">
        <strong>Song</strong>
        <p role="status">{said ? <span className={said.ok ? "set-ok" : "set-bad"}>{said.text}</span> : song ? song.name : busy ? "…" : "No song yet."}</p>
      </div>
      <div className="set-song">
        <input ref={pick} type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav" hidden onChange={(e) => (choose(e.target.files?.[0]), (e.target.value = ""))} />
        <button type="button" className="btn small" disabled={busy} onClick={() => pick.current?.click()}>
          {song ? "Change song" : "Choose song"}
        </button>
        <label>
          Start at
          <input className="set-field" inputMode="decimal" value={from} onChange={(e) => setFrom(e.target.value)} />
          seconds
        </label>
        {song && (
          <>
            <button type="button" className="btn small" disabled={busy || second === song.from} onClick={() => void work(() => moveSongStart(song, second), "Start saved.")}>
              Save start
            </button>
            <button type="button" className="btn small ghost" disabled={busy} onClick={() => void listen()}>
              {playing ? "Stop" : "Play"}
            </button>
            <button type="button" className="btn small ghost" disabled={busy} onClick={() => void work(async () => (await removeSongs(), null), "Song removed.")}>
              Remove
            </button>
          </>
        )}
      </div>
    </div>
  );
}
