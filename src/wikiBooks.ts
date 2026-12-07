// The Wiki's book filter (user, 2026-12-03: "look something up only from the PHB"; docs/wiki-complete.md task 1).
// Every Wiki entry knows its book; each section shows a chip row of the books it has, with counts.

export type WikiBook = "PHB" | "XGE" | "TCE" | "MM" | "DMG";

export const WIKI_BOOKS: { id: WikiBook; short: string; name: string }[] = [
  { id: "PHB", short: "PHB", name: "Player's Handbook" },
  { id: "XGE", short: "Xanathar's", name: "Xanathar's Guide to Everything" },
  { id: "TCE", short: "Tasha's", name: "Tasha's Cauldron of Everything" },
  { id: "MM", short: "Monster Manual", name: "Monster Manual" },
  { id: "DMG", short: "DMG", name: "Dungeon Master's Guide" },
];

/** The book of a data code ("PHB14", "XGE") or a reference line ("Player's Handbook, page 157"). */
export function bookCode(x?: string): WikiBook | undefined {
  if (!x) return undefined;
  if (x === "PHB14" || x === "PHB" || x.startsWith("Player's Handbook") || x.startsWith("Player’s Handbook")) return "PHB";
  if (x === "XGE" || x.startsWith("Xanathar")) return "XGE";
  if (x === "TCE" || x.startsWith("Tasha")) return "TCE";
  if (x === "MM" || x.startsWith("Monster Manual")) return "MM";
  if (x === "DMG" || x.startsWith("Dungeon Master")) return "DMG";
  return undefined;
}

/** How many entries each book has, in the books' order; only books with entries. */
export function bookCounts<T>(list: T[], bookOf: (x: T) => WikiBook | undefined): { id: WikiBook; count: number }[] {
  const n = new Map<WikiBook, number>();
  for (const x of list) {
    const b = bookOf(x);
    if (b) n.set(b, (n.get(b) ?? 0) + 1);
  }
  return WIKI_BOOKS.filter((b) => n.has(b.id)).map((b) => ({ id: b.id, count: n.get(b.id)! }));
}

const KEY = (sec: string) => `cf.wiki.book.${sec}`;

/** The book picked last time in this section ("" = all books). */
export function savedBook(sec: string): WikiBook | "" {
  try {
    const v = localStorage.getItem(KEY(sec));
    return v && WIKI_BOOKS.some((b) => b.id === v) ? (v as WikiBook) : "";
  } catch {
    return "";
  }
}

export function saveBook(sec: string, b: WikiBook | "") {
  try {
    if (b) localStorage.setItem(KEY(sec), b);
    else localStorage.removeItem(KEY(sec));
  } catch {
    /* private window: not remembered */
  }
}
