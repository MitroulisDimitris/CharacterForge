// Escape closes what's open (a card, a tool's panel), one thing at a time: `on` returns false when it had nothing to
// close, so the next one gets the key. `first`: heard before the others (the inner thing, e.g. a picked token on the
// board, which may mount after the page around it). Not while a dialog is on top: that one closes first.
import { useEffect, useRef } from "react";

export function useEscape(on: () => boolean | void, active = true, first = false) {
  const ref = useRef(on);
  ref.current = on;
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector('[aria-modal="true"]')) return;
      if (ref.current() !== false) e.preventDefault();
    };
    window.addEventListener("keydown", h, first);
    return () => window.removeEventListener("keydown", h, first);
  }, [active, first]);
}
