// The element behind a spell's row, awake while the row is pointed at (on touch: for a moment after a tap). Put it inside the row;
// the drawing code loads with the first hover (src/spellFx.ts).
import { useEffect, useRef } from "react";
import { still } from "../look";
import { elementOf } from "../spellElement";

const TAP_MS = 1300;

export function ElementFx({ damage }: { damage: string | undefined }) {
  const kind = elementOf(damage);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const box = ref.current;
    const row = box?.parentElement;
    if (!kind || !box || !row) return;
    let on = false;
    let busy = false;
    let gone = false;
    let stop = () => {};
    let tap = 0;
    const start = () => {
      on = true;
      if (busy || still()) return;
      busy = true;
      import("../spellFx").then(
        ({ wake }) => {
          if (gone) return;
          const canvas = document.createElement("canvas");
          box.append(canvas);
          stop = wake(canvas, kind, () => on, () => {
            canvas.remove();
            busy = false;
          });
        },
        () => (busy = false),
      );
    };
    const enter = (e: PointerEvent) => e.pointerType !== "touch" && start();
    const leave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") on = false;
    };
    const click = (e: MouseEvent) => {
      if ((e as PointerEvent).pointerType !== "touch") return;
      start();
      clearTimeout(tap);
      tap = window.setTimeout(() => (on = false), TAP_MS);
    };
    row.addEventListener("pointerenter", enter);
    row.addEventListener("pointerleave", leave);
    row.addEventListener("click", click);
    return () => {
      gone = true;
      stop();
      clearTimeout(tap);
      box.replaceChildren();
      row.removeEventListener("pointerenter", enter);
      row.removeEventListener("pointerleave", leave);
      row.removeEventListener("click", click);
    };
  }, [kind]);
  return kind ? <span ref={ref} className="el-fx" aria-hidden="true" /> : null;
}
