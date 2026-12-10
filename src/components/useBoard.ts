// Maps in sessions: the board's state kept live (src/board.ts followBoard), and a map picture's signed link. Used by
// the DM's Map tab (SessionMap.tsx) and the players' board (PlayerBoard.tsx).
import { useCallback, useEffect, useRef, useState } from "react";
import { boardError, followBoard, loadBoard, pictureUrl, type BoardLive, type BoardState } from "../board";
import type { Square } from "../grid";

/** The board's state, kept live. null while loading; "missing" when the database update hasn't been run. */
export function useBoard(sessionId: string, me: string, isHost: boolean) {
  const [state, setState] = useState<BoardState | null | "missing">(null);
  const [error, setError] = useState("");
  const [sliding, setSliding] = useState<Record<string, Square>>({});
  const live = useRef<BoardLive | null>(null);

  const reload = useCallback(async () => {
    try {
      const b = await loadBoard(sessionId);
      setState(b ?? "missing");
      setError("");
    } catch (e) {
      setError(boardError(e));
    }
  }, [sessionId]);

  useEffect(() => {
    void reload();
  }, [reload]);
  // whether the areas table exists (known after the first read): the live link listens to it only then
  const withAreas = !!state && state !== "missing" && state.areas !== null;
  const withDrawings = !!state && state !== "missing" && state.drawings !== null;
  const ready = state !== null;

  useEffect(() => {
    if (!ready) return;
    const dropSlide = (id: string) =>
      setSliding((s) => {
        if (!s[id]) return s;
        const next = { ...s };
        delete next[id];
        return next;
      });
    const l = followBoard(
      sessionId,
      me,
      (e) => {
        if (e.type === "change") {
          void reload();
          return;
        }
        if (e.type === "drag") {
          setSliding((s) => ({ ...s, [e.id]: { x: e.x, y: e.y } }));
          return;
        }
        setState((st) => {
          if (!st || st === "missing") return st;
          if (e.type === "token") {
            dropSlide(e.token.id);
            const rest = st.tokens.filter((t) => t.id !== e.token.id);
            return { ...st, tokens: e.token.hidden && !isHost ? rest : [...rest, e.token] };
          }
          if (e.type === "area") {
            const rest = (st.areas ?? []).filter((a) => a.id !== e.area.id);
            return { ...st, areas: e.area.hidden && !isHost ? rest : [...rest, e.area] };
          }
          // removed, or hidden by the DM ("gone"): a token or an area
          dropSlide(e.id);
          return { ...st, tokens: st.tokens.filter((t) => t.id !== e.id), areas: st.areas && st.areas.filter((a) => a.id !== e.id) };
        });
      },
      // polling (no live link) and catching up after a reconnect: everything is read again, so a token or area the DM
      // hid meanwhile goes too
      () => void reload(),
      withAreas,
      withDrawings,
    );
    live.current = l;
    return () => {
      l.stop();
      live.current = null;
    };
  }, [sessionId, me, isHost, reload, ready, withAreas, withDrawings]);

  return { state, setState, error, setError, reload, sliding, live };
}

/** A map picture's signed link. */
export function usePicture(path: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    setUrl(null);
    if (path) pictureUrl(path).then((u) => !off && setUrl(u), () => {});
    return () => {
      off = true;
    };
  }, [path]);
  return url;
}
