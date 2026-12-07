// The book's own text for the magic items the SRD leaves out (docs/wiki-complete.md task 4): Xanathar's common items,
// Tasha's items and the DMG's others. public/item-text-2014.json, made by scripts/itemtext.py (checked against a second
// reading of each page). Same shape as the spell text, so SpellParts shows it.
import { useEffect, useState } from "react";
import type { SpellPart } from "./spellText";

export interface ItemText {
  book: "XGE" | "TCE" | "DMG";
  page: number;
  text: SpellPart[];
}
export type ItemTexts = Record<string, ItemText>;

let file: Promise<ItemTexts> | null = null;
export function loadItemTexts(): Promise<ItemTexts> {
  file ??= fetch(`${import.meta.env.BASE_URL}item-text-2014.json`)
    .then((r) => (r.ok ? (r.json() as Promise<ItemTexts>) : Promise.reject(new Error(`item text ${r.status}`))))
    .catch((e) => {
      file = null;
      throw e;
    });
  return file;
}

/** The texts once loaded (null before, or if the file can't be loaded: the short write-up shows then). */
export function useItemTexts(): ItemTexts | null {
  const [t, setT] = useState<ItemTexts | null>(null);
  useEffect(() => {
    let live = true;
    loadItemTexts().then(
      (x) => live && setT(x),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  return t;
}
