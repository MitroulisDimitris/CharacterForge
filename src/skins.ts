// Skins: how the app looks. A skin is a colour/texture set (CSS tokens under
// :root[data-theme="<id>"] in src/styles/theme.css or skins.css) plus a layout:
//   "classic" — top bar + content + summary column (the original layout)
//   "hero"    — left hero sidebar with the character (see the UI rules in CLAUDE.md)
// To add a skin: add an entry here and its tokens in src/styles/ (theme.css).

export type SkinId = "dark" | "light";
export type SkinLayout = "classic" | "hero";

export interface Skin {
  id: SkinId;
  name: string;
  description: string;
  layout: SkinLayout;
}

export const SKINS: Skin[] = [
  { id: "dark", name: "Dark", description: "Character sidebar, textured dark, glowing choices", layout: "hero" },
  { id: "light", name: "Light", description: "The Dark look on book-paper parchment: same layout, same screens", layout: "hero" },
];

// Dark (the hero sidebar look) is the default (user, 2026-12-07: the old "Hero" skin was renamed Dark and the original classic Dark removed).
export const DEFAULT_SKIN: SkinId = "dark";
// "parchment" is the old name of Light
export const skinOf = (id: string | null | undefined): Skin => SKINS.find((s) => s.id === (id === "parchment" ? "light" : id)) ?? SKINS.find((s) => s.id === DEFAULT_SKIN)!;
