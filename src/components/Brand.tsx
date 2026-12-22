import type { Theme } from "../storage";
import { SKINS } from "../skins";
import { showSkin, still } from "../look";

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

/** Switches the skin with a soft cross-fade (the View Transitions API where there is one, else a short colour fade); no motion when
 *  motion is off. The attributes are set here too so the new look is on screen inside the transition. */
export function changeSkin(next: Theme, apply: (t: Theme) => void) {
  const root = document.documentElement;
  const set = () => {
    showSkin(next);
    apply(next);
  };
  if (still()) return set();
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
