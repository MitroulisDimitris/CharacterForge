// Touch screens can't hover: help text that says "Hover…" says "Tap…" there instead (user, 2026-12-10). A tap on an
// option usually picks it too, so the tap wording says so.

/** True on a screen with no hover (phones, most tablets), read once at load. */
export const noHover = typeof window !== "undefined" && !!window.matchMedia?.("(hover: none)").matches;

/** The hover sentence on a computer, the tap sentence on a touch screen. */
export const hoverOr = (hover: string, tap: string) => (noHover ? tap : hover);
