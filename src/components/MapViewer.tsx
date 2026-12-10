// Workshop on a phone: maps can be looked at, not built (user, 2026-12-10). The map is drawn as one picture by the same
// code a session's board uses (src/boardPicture.ts), smaller for a phone; the card's thumbnail shows until it's ready,
// and stays if drawing fails. Tap the picture to switch between "fit the screen" and full size (scroll around it);
// pinching zooms as on any page.
import { useEffect, useRef, useState } from "react";
import { drawForSession } from "../boardPicture";
import { sizeLabel, type MapRow } from "../maps";

/** Long side of the picture on a phone: well under iPhone Safari's canvas limit. */
const PHONE_MAX = 2048;

export function MapViewer({ map, onClose }: { map: MapRow; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<"drawing" | "ready" | "failed">("drawing");
  const [full, setFull] = useState(false);
  const backRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let off = false;
    let made: string | null = null;
    drawForSession(map.id, PHONE_MAX).then(
      (p) => {
        if (off) return;
        made = URL.createObjectURL(p.blob);
        setUrl(made);
        setState("ready");
      },
      () => !off && setState("failed"),
    );
    return () => {
      off = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [map.id]);

  useEffect(() => {
    backRef.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const src = url ?? map.thumb;
  return (
    <div className="map-viewer" role="dialog" aria-modal="true" aria-label={map.name}>
      <header className="map-viewer-head">
        <button ref={backRef} type="button" className="btn ghost small" onClick={onClose}>
          ‹ Workshop
        </button>
        <span className="map-viewer-title">
          <strong>{map.name}</strong>
          <span className="muted">{sizeLabel(map.ft)}</span>
        </span>
      </header>
      <div className={`map-viewer-body${full && url ? " full" : ""}`}>
        {src ? (
          <img src={src} alt={map.name} onClick={() => url && setFull((f) => !f)} />
        ) : null}
        {state !== "ready" && (
          <p className="map-viewer-note" role="status">
            {state === "drawing" ? "Drawing the map…" : src ? "Only a small picture of this map could be shown." : "This map couldn't be drawn."}
          </p>
        )}
      </div>
      {state === "ready" && <p className="map-viewer-tip muted">Tip · Tap the map to see it full size.</p>}
    </div>
  );
}
