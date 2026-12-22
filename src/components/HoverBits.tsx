// Small drawn pieces that move when pointed at (docs/alive-plan.md, idea 10; motions in styles/hover.css).
const line = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** The arrow of a Level up button: climbs while the button is pointed at (the button needs the class "climb"). */
export const LevelArrow = () => (
  <span className="climb-arrow" aria-hidden="true">
    <svg {...line} viewBox="0 0 24 24" width="17" height="17" strokeWidth="2.4">
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  </span>
);

export const CupIcon = () => (
  <svg {...line} className="rest-icon cup" viewBox="0 0 24 24" width="17" height="17" strokeWidth="1.8">
    <path d="M4 11h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 12h2a2 2 0 0 1 0 5h-2" />
    <path className="steam" d="M8 8c-1.5-2 1.5-3 0-5" />
    <path className="steam two" d="M13 8c-1.5-2 1.5-3 0-5" />
  </svg>
);

export const MoonIcon = () => (
  <svg {...line} className="rest-icon moon" viewBox="0 0 24 24" width="17" height="17" strokeWidth="1.8">
    <path className="disc" d="M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z" />
    <path className="star" d="M19 3v4M17 5h4" />
  </svg>
);

/** The ⋯ of a menu button: its dots hop. */
export const Dots = () => (
  <span className="dots" aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
);
