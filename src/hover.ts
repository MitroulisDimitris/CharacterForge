// The pointer's own effects (docs/alive-plan.md, ideas 8 and 10): the light it carries over the cards you pick from, and the tab line
// that follows it. One set of listeners for the whole app, only for a mouse or pen; a finger has no hover. Styles: styles/hover.css.
import { still } from "./look";

/** The page's zoom (App size): CSS lengths are screen pixels divided by it. */
const zoom = () => Number(getComputedStyle(document.documentElement).getPropertyValue("--z")) || 1;

function torch() {
  let grid: Element | null = null;
  let at = { x: 0, y: 0 };
  let raf = 0;
  const cards = () => grid?.querySelectorAll<HTMLElement>(".option") ?? [];
  const light = () => {
    raf = 0;
    const z = zoom();
    // read every place first, then write: no layout work in between
    const to = [...cards()].map((el) => ({ el, r: el.getBoundingClientRect() }));
    for (const { el, r } of to) {
      el.style.setProperty("--mx", `${((at.x - r.left) / z).toFixed(0)}px`);
      el.style.setProperty("--my", `${((at.y - r.top) / z).toFixed(0)}px`);
    }
  };
  const out = () => {
    cards().forEach((el) => (el.style.removeProperty("--mx"), el.style.removeProperty("--my")));
    grid?.classList.remove("torch");
    grid = null;
  };
  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      const g = (e.target as Element | null)?.closest?.(".option-grid") ?? null;
      if (g !== grid) {
        if (grid) out();
        if (!g || still()) return;
        grid = g;
        g.classList.add("torch");
      }
      if (!g) return;
      at = { x: e.clientX, y: e.clientY };
      raf ||= requestAnimationFrame(light);
    },
    { passive: true },
  );
  document.documentElement.addEventListener("pointerleave", out);
}

function tabLine() {
  let nav: HTMLElement | null = null;
  let gone = 0;
  const to = (b: HTMLElement) => {
    nav?.style.setProperty("--line-x", `${b.offsetLeft}px`);
    nav?.style.setProperty("--line-w", `${b.offsetWidth}px`);
  };
  const leave = () => {
    const n = nav;
    if (!n) return;
    const on = n.querySelector<HTMLElement>(":scope > .on");
    if (on) to(on);
    gone = window.setTimeout(() => {
      n.classList.remove("lined");
      if (nav === n) nav = null;
    }, 300);
  };
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType === "touch" || still()) return;
    const el = e.target as Element | null;
    const n = el?.closest?.<HTMLElement>(".tabs") ?? null;
    if (!n) return;
    const b = el!.closest<HTMLElement>(".tabs > button");
    if (!b) return;
    clearTimeout(gone);
    if (n !== nav || !n.classList.contains("lined")) {
      nav?.classList.remove("lined");
      nav = n;
      // the line starts under the open tab, then travels
      const on = n.querySelector<HTMLElement>(":scope > .on");
      if (on) to(on);
      n.classList.add("lined");
      void n.offsetWidth;
      n.addEventListener("pointerleave", leave, { once: true });
    }
    to(b);
  });
}

export function startHover() {
  torch();
  tabLine();
}
