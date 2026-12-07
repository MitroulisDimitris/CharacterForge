// Writes scripts/out/book-items.json (id, name, source of every item in src/bookItems.ts) for scripts/itemtext.py.
//   npx vite-node scripts/bookItemsList.ts
import fs from "fs";
import { BOOK_ITEMS } from "../src/bookItems";

fs.mkdirSync("scripts/out", { recursive: true });
fs.writeFileSync("scripts/out/book-items.json", JSON.stringify(BOOK_ITEMS.map((x) => ({ id: x.id, name: x.name, source: x.source }))));
console.log(BOOK_ITEMS.length, "items -> scripts/out/book-items.json");
