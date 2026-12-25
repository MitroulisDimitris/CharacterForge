// A book table you roll on (src/rollTable.ts): a die above it, what came up beside the die, and its row marked. The dice in the
// text and in the result roll too.
import { Fragment, useState, type ReactNode } from "react";
import { rowFor, rowText, rulePieces, tableDie } from "../rollTable";
import { RollChip, useCanRoll } from "./Dice";

/** A sentence of a rules page with its dice as chips. */
export const ruleProse = (text: string): ReactNode =>
  rulePieces(text).map((p, i) =>
    p.dice ? (
      <RollChip key={i} label={`Roll ${p.text}`} spec={{ label: p.text, kind: "free", ...p.dice, tone: "player" }}>
        {p.text}
      </RollChip>
    ) : (
      <Fragment key={i}>{p.text}</Fragment>
    ),
  );

/** `children` draws the table, given the row that came up (-1: none yet). */
export function RollTable({ table, children }: { table: string[][]; children: (picked: number) => ReactNode }) {
  const [came, setCame] = useState<{ total: number; row: number } | null>(null);
  const die = tableDie(table);
  if (!useCanRoll() || !die) return <>{children(-1)}</>;
  const [head, ...rows] = table;
  return (
    <>
      <div className="roll-table-top">
        <RollChip
          label={`Roll ${die.label} on this table`}
          spec={{ label: head[1] || die.label, kind: "free", groups: die.groups, tone: "player", again: true, onDone: (r) => setCame({ total: r.total, row: rowFor(die, r.total) }) }}
        >
          Roll {die.label}
        </RollChip>
        {came && rows[came.row] && (
          <p role="status">
            <strong>{came.total}</strong> {ruleProse(rowText(head, rows[came.row]))}
          </p>
        )}
      </div>
      {children(came?.row ?? -1)}
    </>
  );
}
