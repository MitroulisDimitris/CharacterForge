import type { Theme } from "../storage";
import { useEffect, useState } from "react";
import { SKINS, skinOf } from "../skins";
import { applyUiSize, readUiSize, stepUiSize, UI_SIZES } from "../uiSize";

export function Brand({ onClick }: { onClick?: () => void }) {
  const inner = (
    <>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 4 56 18v28L32 60 8 46V18z" className="brand-hex" />
        <path d="M32 16 42 32 32 48 22 32z" className="brand-gem" />
      </svg>
      <span>Character Forge</span>
    </>
  );
  return onClick ? (
    <button type="button" className="brand brand-btn" onClick={onClick} title="My characters">
      {inner}
    </button>
  ) : (
    <div className="brand">{inner}</div>
  );
}

/** Switches the skin with a soft cross-fade (the View Transitions API where there is one, else a short colour fade); no motion when the
 *  person prefers reduced motion. The attributes are set here too so the new look is on screen inside the transition. */
function changeSkin(next: Theme, apply: (t: Theme) => void) {
  const root = document.documentElement;
  const set = () => {
    root.dataset.theme = next;
    root.dataset.layout = skinOf(next).layout;
    apply(next);
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return set();
  const vt = (document as Document & { startViewTransition?: (cb: () => Promise<void> | void) => unknown }).startViewTransition;
  if (vt) {
    vt.call(document, async () => {
      set();
      await new Promise((r) => setTimeout(r, 80)); // let the page re-render in the new look before it is captured
    });
    return;
  }
  root.classList.add("skin-fade");
  set();
  window.setTimeout(() => root.classList.remove("skin-fade"), 500);
}

/** Skin picker (how the app looks): a Dark / Light switch while there are two skins, a menu if more are added in skins.ts. */
export function SkinPicker({ theme, onChange }: { theme: Theme; onChange: (t: Theme) => void }) {
  return (
    <div className="skin-box">
      <SkinSwitch theme={theme} onChange={onChange} />
      <UiSize />
    </div>
  );
}

/** − 100% + : how big the whole app is drawn (src/uiSize.ts). Tapping the number goes back to 100%. */
function UiSize() {
  const [size, setSize] = useState(readUiSize);
  useEffect(() => {
    const on = () => setSize(readUiSize());
    window.addEventListener("ui-size", on);
    return () => window.removeEventListener("ui-size", on);
  }, []);
  const go = (next: number) => {
    applyUiSize(next);
    setSize(next);
  };
  return (
    <div className="ui-size" role="group" aria-label="Size of the app">
      <span className="ui-size-lbl">Size</span>
      <button type="button" aria-label="Smaller" disabled={size === UI_SIZES[0]} onClick={() => go(stepUiSize(size, -1))}>
        −
      </button>
      <button type="button" className="ui-size-now" title="Back to 100%" aria-label={`${Math.round(size * 100)}%, back to 100%`} onClick={() => go(1)}>
        {Math.round(size * 100)}%
      </button>
      <button type="button" aria-label="Bigger" disabled={size === UI_SIZES[UI_SIZES.length - 1]} onClick={() => go(stepUiSize(size, 1))}>
        +
      </button>
    </div>
  );
}

function SkinSwitch({ theme, onChange }: { theme: Theme; onChange: (t: Theme) => void }) {
  if (SKINS.length === 2) {
    const [dark, light] = SKINS;
    const isLight = theme === light.id;
    return (
      <button
        type="button"
        role="switch"
        aria-checked={isLight}
        aria-label="Light look"
        title="Switch between the dark and the light look"
        className={`skin-switch ${isLight ? "light" : "dark"}`}
        onClick={() => changeSkin(isLight ? dark.id : light.id, onChange)}
      >
        <span className="skin-lbl skin-lbl-dark">Dark</span>
        <span className="skin-track" aria-hidden="true">
          <span className="skin-knob" />
        </span>
        <span className="skin-lbl skin-lbl-light">Light</span>
      </button>
    );
  }
  return (
    <label className="skin-pick" title="Change how the app looks">
      <span>Skin</span>
      <select value={theme} onChange={(e) => changeSkin(e.target.value as Theme, onChange)}>
        {SKINS.map((s) => (
          <option key={s.id} value={s.id} title={s.description}>
            {s.name}
          </option>
        ))}
      </select>
    </label>
  );
}
