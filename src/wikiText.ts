// The book's own text for the Wiki's feats, races and backgrounds (docs/wiki-complete.md task 6): public/wiki-text-2014.json,
// made by scripts/entrytext.py (checked against a second reading of each page), keyed like wikiRefs ("feat:alert").
// Same shape as the spell text, so SpellParts shows it.
import { useEffect, useState } from "react";
import type { SpellPart } from "./spellText";

export interface WikiText {
  book: string;
  page: number;
  text: SpellPart[];
}
export type WikiTexts = Record<string, WikiText>;

let file: Promise<WikiTexts> | null = null;
export function loadWikiTexts(): Promise<WikiTexts> {
  file ??= fetch(`${import.meta.env.BASE_URL}wiki-text-2014.json`)
    .then((r) => (r.ok ? (r.json() as Promise<WikiTexts>) : Promise.reject(new Error(`wiki text ${r.status}`))))
    .catch((e) => {
      file = null;
      throw e;
    });
  return file;
}

/** The texts once loaded (null before, or if the file can't be loaded: the summaries show then). */
export function useWikiTexts(): WikiTexts | null {
  const [t, setT] = useState<WikiTexts | null>(null);
  useEffect(() => {
    let live = true;
    loadWikiTexts().then(
      (x) => live && setT(x),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  return t;
}
