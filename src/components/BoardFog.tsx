// Maps in sessions: the fog over the board (docs/maps-in-sessions.md task 8). One canvas pixel per square, stretched over
// the map and softened by the browser's scaling. Players see it solid; the DM sees through it (dimmed) to place things.
import { useEffect, useRef } from "react";
import { getBit, type Bits } from "../grid";

/** `tone`: "unseen" (out of a player's sight, the map still faintly there) or "walls" (the DM painting walls, red). */
export function BoardFog({ bits, w, h, px, solid, tone }: { bits: Bits; w: number; h: number; px: number; solid: boolean; tone?: "unseen" | "walls" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext("2d");
    if (!g) return;
    const img = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      if (!getBit(bits, i)) continue;
      const [r, gr, b] = tone === "walls" ? [196, 52, 44] : [11, 9, 8];
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = gr;
      img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, [bits, w, h, tone]);
  return <canvas ref={ref} className={`board-fog${solid ? " solid" : ""}${tone ? ` ${tone}` : ""}`} width={w} height={h} style={{ width: w * px, height: h * px }} aria-hidden="true" />;
}
