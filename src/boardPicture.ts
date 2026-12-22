// Maps in sessions: a Workshop map drawn as one picture for a session's board. The builder (public/map-builder/) is
// opened in a hidden frame on the DM's computer, given the map, and asked for {cf:"picture"} (no grid, no DM notes).
// Players only ever download the picture.
import type { Picture } from "./board";
import { loadMap } from "./maps";
import { workshopWalls, type WorkshopItem } from "./workshopWalls";

/** Long side of the picture players get: iPhone Safari refuses canvases over about 16.7 million pixels. */
export const PICTURE_MAX = 4096;

type FromBuilder = { cf?: string; blob?: Blob; w?: number; h?: number; px?: number; error?: string };

export async function drawForSession(mapId: string, max = PICTURE_MAX): Promise<Picture & { name: string; updated: number }> {
  const { row, data, terrain } = await loadMap(mapId);
  const frame = document.createElement("iframe");
  frame.title = "Drawing the map";
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  // on the page (a hidden frame may not draw) but invisible and out of the way
  frame.style.cssText = "position:fixed;left:0;top:0;width:900px;height:600px;opacity:0;pointer-events:none;z-index:-1;border:0";
  frame.src = "/map-builder/index.html?embed=1";
  try {
    const pic = await new Promise<Picture>((resolve, reject) => {
      const timer = window.setTimeout(() => done(new Error("Drawing the map took too long. Try again.")), 60_000);
      const post = (m: unknown) => frame.contentWindow?.postMessage(m, location.origin);
      const onMsg = (e: MessageEvent) => {
        if (e.source !== frame.contentWindow || e.origin !== location.origin) return;
        const m = e.data as FromBuilder;
        if (m?.cf === "ready") {
          post({ cf: "open", data: { ...data, name: row.name }, terrain });
          post({ cf: "picture", max });
        } else if (m?.cf === "picture") {
          if (m.error || !m.blob || !m.w || !m.h || !m.px) done(new Error(m.error || "The map couldn't be drawn."));
          else done(null, { blob: m.blob, w: m.w, h: m.h, px: m.px });
        }
      };
      function done(err: Error | null, p?: Picture) {
        window.clearTimeout(timer);
        window.removeEventListener("message", onMsg);
        if (err) reject(err);
        else resolve(p!);
      }
      window.addEventListener("message", onMsg);
      document.body.appendChild(frame);
    });
    const items = (data as { items?: WorkshopItem[] }).items;
    return { ...pic, walls: workshopWalls(items, pic.w, pic.h), name: row.name, updated: row.updated };
  } finally {
    frame.remove();
  }
}
