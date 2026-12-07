// One row of book chips for a Wiki section: "All books · PHB 241 · Xanathar's 95 …" (docs/wiki-complete.md task 1).
import { useState } from "react";
import { WIKI_BOOKS, saveBook, savedBook, type WikiBook } from "../wikiBooks";

/** The picked book for a section, remembered between visits. */
export function useBook(sec: string) {
  const [book, set] = useState<WikiBook | "">(() => savedBook(sec));
  return [book, (b: WikiBook | "") => (saveBook(sec, b), set(b))] as const;
}

export function BookChips({ counts: given, value, onChange }: { counts: readonly { id: WikiBook; count: number }[]; value: WikiBook | ""; onChange: (b: WikiBook | "") => void }) {
  let counts = [...given];
  // One book only: nothing to pick (unless an old pick no longer has entries, then offer the way back).
  if (counts.length < 2 && !value) return null;
  const total = counts.reduce((a, b) => a + b.count, 0);
  // The picked book stays visible (at 0) when the search finds nothing in it.
  if (value && !counts.some((c) => c.id === value)) counts = WIKI_BOOKS.filter((b) => b.id === value || counts.some((c) => c.id === b.id)).map((b) => counts.find((c) => c.id === b.id) ?? { id: b.id, count: 0 });
  return (
    <div className="lk-filters book-chips" role="radiogroup" aria-label="Book">
      <button type="button" role="radio" aria-checked={!value} className={`lk-kind ${!value ? "on" : ""}`} onClick={() => onChange("")}>
        All books <span className="chip-count">{total}</span>
      </button>
      {counts.map(({ id, count }) => {
        const b = WIKI_BOOKS.find((x) => x.id === id)!;
        return (
          <button key={id} type="button" role="radio" aria-checked={value === id} className={`lk-kind ${value === id ? "on" : ""}`} title={b.name} onClick={() => onChange(id)}>
            {b.short} <span className="chip-count">{count}</span>
          </button>
        );
      })}
    </div>
  );
}
