// Random tables in the book's pages (the Wiki's DM and Rules sections): which die a table wants, which row a total lands on,
// and the dice inside a sentence ("4d6 × 100", "1d4 + 2 wolves").
import { parseDice, type DiceGroup } from "./dice/roll";

export interface TableDie {
  /** "d100", "d12 + d8" */
  label: string;
  groups: DiceGroup[];
  /** The totals of each row, in the table's order. */
  rows: [number, number][];
}

/** "07–16" → [7, 16], "00" → [100, 100] on a d100. */
function rangeOf(cell: string, max: number): [number, number] | null {
  const m = /^(\d+)(?:\s*[–—-]\s*(\d+))?$/.exec(cell.trim());
  if (!m) return null;
  const n = (s: string) => (max === 100 && Number(s) === 0 ? 100 : Number(s));
  return [n(m[1]), n(m[2] ?? m[1])];
}

/** The die of a table you roll on: its first column is a die ("d100") and its rows cover every total once. Else null
 *  (a price list, or a roll that also adds something of yours, like "d100 + Level"). */
export function tableDie(table: string[][]): TableDie | null {
  const [head, ...rows] = table;
  const label = head?.[0] ?? "";
  if (!/^d\d+( \+ d\d+)?$/.test(label)) return null;
  const p = parseDice(label.replace(/\bd/g, "1d"));
  if (!p) return null;
  const max = p.groups.reduce((s, g) => s + g.sides, 0);
  let next = p.groups.length;
  const ranges: [number, number][] = [];
  for (const r of rows) {
    const x = rangeOf(r[0], max);
    if (!x || x[0] !== next || x[1] < x[0]) return null;
    ranges.push(x);
    next = x[1] + 1;
  }
  return next === max + 1 ? { label, groups: p.groups, rows: ranges } : null;
}

export const rowFor = (die: TableDie, total: number) => die.rows.findIndex(([a, b]) => total >= a && total <= b);

/** What a row says, in one line: a table of two columns its text, a wider one each filled cell with its column's name. */
export function rowText(head: string[], row: string[]): string {
  if (row.length === 2) return row[1];
  const cells = row.slice(1).flatMap((c, i) => (c && !/^[—–-]$/.test(c) ? [head[i + 1] ? `${head[i + 1]}: ${c}` : c] : []));
  return cells.join(" · ") || "Nothing";
}

export interface RulePiece {
  text: string;
  dice?: { groups: DiceGroup[]; bonus: number; times?: number };
}
const DICE = /\b\d+d\d+(?:\s*[+−-]\s*\d+(?![\dd]))?(?:(?:\s*×\s*|\s+x\s+)([\d,]*\d))?/g;
/** A sentence cut into plain text and dice that roll. */
export function rulePieces(text: string): RulePiece[] {
  const out: RulePiece[] = [];
  let at = 0;
  for (const m of text.matchAll(DICE)) {
    const p = parseDice(m[0].replace(/\s*[×x].*$/, ""));
    if (!p) continue;
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    out.push({ text: m[0], dice: { ...p, times: m[1] ? Number(m[1].replace(/,/g, "")) : undefined } });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}
