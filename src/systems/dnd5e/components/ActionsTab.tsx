import { useMemo, useRef, useState } from "react";
import type { TabProps } from "../../types";
import type { Character } from "../character";
import type { Derived } from "../derive";
import { actionsOf, type ActionGroup, type ActionRow, type ActionsView, type SpellOption } from "../actions";
import { resources5e } from "../resources";
import { attackRolls } from "../rollSpecs";
import { ScoreInfo } from "../../../components/ScoreInfo";
import { levelLabel } from "../data/spells";
import { ResourcePips } from "../../../components/ResourcePips";
import { RollChip } from "../../../components/Dice";
import { Card } from "../../../components/ui";

/**
 * Actions tab (user feedback 2026-12-05, docs/actions-tab.md): what this character can do on a turn, by kind, with the
 * cost of each and whether it can be done right now. A reference, not a tracker: nothing here is stored.
 * Phones: one column and a jump bar; wide screens: Action | Bonus action | Reaction side by side.
 */
export function ActionsTab({ c, d, set }: TabProps<Character, Derived>) {
  const pools = useMemo(() => resources5e(c, d), [c, d]);
  const v = useMemo(() => actionsOf(c, d, pools), [c, d, pools]);
  const refs = { action: useRef<HTMLDivElement>(null), bonus: useRef<HTMLDivElement>(null), reaction: useRef<HTMLDivElement>(null), more: useRef<HTMLDivElement>(null) };
  const jump = (k: keyof typeof refs) => refs[k].current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const poolOf = (id: string) => pools.find((p) => p.id === id);
  const hasMore = v.free.rows.length + v.boost.rows.length + v.always.length > 0;

  return (
    <div className="actions-tab">
      <nav className="actions-jump" aria-label="Jump to">
        <button type="button" onClick={() => jump("action")}>
          Action
        </button>
        <button type="button" onClick={() => jump("bonus")}>
          Bonus action
        </button>
        <button type="button" onClick={() => jump("reaction")}>
          Reaction
        </button>
        {hasMore && (
          <button type="button" onClick={() => jump("more")}>
            More
          </button>
        )}
      </nav>
      <Effects v={v} />
      <div className="actions-cols">
        <div ref={refs.action} className="actions-anchor">
          <Group title="Action" sub="One on your turn" g={v.action} v={v} c={c} d={d} set={set} poolOf={poolOf} spellTitle="Cast a spell" />
        </div>
        <div ref={refs.bonus} className="actions-anchor">
          <Group title="Bonus action" sub="One per turn, when something gives it" g={v.bonus} v={v} c={c} d={d} set={set} poolOf={poolOf} spellTitle="Bonus action spells" />
        </div>
        <div ref={refs.reaction} className="actions-anchor">
          <Group title="Reaction" sub="One until your next turn" g={v.reaction} v={v} c={c} d={d} set={set} poolOf={poolOf} spellTitle="Reaction spells" />
        </div>
      </div>
      <div ref={refs.more} className="actions-cols actions-more">
        {v.free.rows.length > 0 && <Group title="No action needed" sub="Along with your turn" g={v.free} v={v} c={c} d={d} set={set} poolOf={poolOf} />}
        {v.boost.rows.length > 0 && <Group title="Add to an attack or a spell" sub="Boosts, not actions of their own" g={v.boost} v={v} c={c} d={d} set={set} poolOf={poolOf} />}
        {v.always.length > 0 && (
          <Card title="Anything else you can try" className="actions-group">
            <ul className="actions-list">
              {v.always.map((r) => (
                <Row key={r.id} r={r} c={c} d={d} set={set} poolOf={poolOf} />
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}

/** Conditions and exhaustion that change what you can do. */
function Effects({ v }: { v: ActionsView }) {
  if (!v.effects.length && !v.blocked) return null;
  return (
    <section className={`actions-effects ${v.blocked ? "blocked" : ""}`} aria-label="What your conditions change">
      {v.blocked && <p className="actions-blocked">{v.blocked}</p>}
      <ul>
        {v.effects.map((e) => (
          <li key={e.id}>
            <strong>{e.name}</strong> <span>{e.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Common = { c: Character; d: Derived; set: TabProps<Character, Derived>["set"]; poolOf: (id: string) => ReturnType<typeof resources5e>[number] | undefined };

function Group({ title, sub, g, v, spellTitle, ...p }: Common & { title: string; sub: string; g: ActionGroup; v: ActionsView; spellTitle?: string }) {
  const empty = !g.rows.length && !g.spells.length;
  // the book's eight standard actions are a row of chips, not eight rows
  const std = g.rows.filter((r) => r.type === "standard" && r.kind === "action");
  const main = g.rows.filter((r) => !std.includes(r));
  // each pool the rows spend from, once (tap a pip to spend or get one back)
  const uses = [...new Set(main.flatMap((r) => (r.pool ? [r.pool.id] : [])))].flatMap((id) => {
    const pool = p.poolOf(id);
    return pool ? [pool] : [];
  });
  return (
    <Card title={title} aside={<span className="muted">{sub}</span>} className="actions-group">
      {title === "Action" && v.attackNote && <p className="actions-note">{v.attackNote}</p>}
      {empty && <p className="muted">Nothing for this character yet.</p>}
      {main.length > 0 && (
        <ul className="actions-list">
          {main.map((r) => (
            <Row key={r.id} r={r} {...p} />
          ))}
        </ul>
      )}
      {uses.length > 0 && (
        <div className="actions-spells actions-uses">
          <h4>Uses left</h4>
          <ResourcePips c={p.c} pools={uses} set={p.set} compact />
        </div>
      )}
      {g.spells.length > 0 && <Spells title={spellTitle ?? "Spells"} list={g.spells} {...p} />}
      {std.length > 0 && <Standard rows={std} />}
      {g.tip && <p className="actions-tip">{g.tip}</p>}
    </Card>
  );
}

/** The standard actions: names in a wrapping row, tap one for the book's words. */
function Standard({ rows }: { rows: ActionRow[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const cur = rows.find((r) => r.id === open);
  return (
    <div className="actions-spells actions-standard">
      <h4>Standard actions</h4>
      <div className="actions-chips">
        {rows.map((r) => (
          <button key={r.id} type="button" className={`actions-chip ${r.ok ? "" : "off"} ${open === r.id ? "on" : ""}`} aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
            {r.name}
          </button>
        ))}
      </div>
      {cur && (
        <div className="actions-detail">
          {cur.tags.map((t) => (
            <p key={t} className="actions-note">
              {t}
            </p>
          ))}
          {!cur.ok && cur.why && <p className="actions-why">{cur.why}</p>}
          {cur.text.map((t, i) => (
            <p key={i}>{t}</p>
          ))}
          <span className="actions-src">{cur.source}</span>
        </div>
      )}
    </div>
  );
}

/** One row: name, cost, tags; tap for the text. */
function Row({ r, d }: Common & { r: ActionRow }) {
  const [open, setOpen] = useState(false);
  const rolls = r.attack ? attackRolls(d, r.attack) : null;
  const more = r.text.length > 0 || !!r.note || (r.rolls?.length ?? 0) > 0 || !!r.why;
  return (
    <li className={`actions-row ${r.ok ? "" : "off"} ${open ? "open" : ""}`}>
      <div className="actions-row-main">
        {more ? (
          <button type="button" className="actions-row-name" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <span className="actions-name">{r.name}</span>
            <span className="actions-src">{r.source}</span>
          </button>
        ) : (
          <div className="actions-row-name">
            <span className="actions-name">{r.name}</span>
            <span className="actions-src">{r.source}</span>
          </div>
        )}
        <span className="actions-meta">
          {r.cost && <span className="actions-cost">{r.cost}</span>}
          {r.tags.map((t) => (
            <span key={t} className={`actions-tag ${/^(Disadvantage|Ends)/.test(t) ? "warn" : ""}`}>
              {t}
            </span>
          ))}
          {rolls && (
            <span className="attack-rolls-chips">
              {rolls.hit ? (
                <RollChip spec={rolls.hit} label={`Roll ${r.name} attack, ${r.attack!.bonus} to hit`}>
                  {rolls.hitText} to hit
                </RollChip>
              ) : (
                <span className="muted">{r.attack!.bonus}</span>
              )}
              {rolls.damage ? (
                <RollChip spec={rolls.damage} fire={rolls.fire} label={`Roll ${r.name} damage, ${rolls.damageText}`}>
                  {rolls.damageText}
                </RollChip>
              ) : (
                <span className="muted">{r.attack!.damage}</span>
              )}
              {r.attack!.info && <ScoreInfo b={r.attack!.info} inline />}
            </span>
          )}
        </span>
      </div>
      {!r.ok && r.why && <p className="actions-why">{r.why}</p>}
      {open && (
        <div className="actions-detail">
          {r.note && <p className="actions-note">{r.note}</p>}
          {r.text.map((t, i) => (
            <p key={i}>{t}</p>
          ))}
          {r.rolls && r.rolls.length > 0 && (
            <span className="attack-rolls-chips">
              {r.rolls.map((x) => (
                <RollChip key={x.name} spec={x.spec} label={`Roll ${x.name}, ${x.text}`}>
                  {x.name}: {x.text}
                </RollChip>
              ))}
            </span>
          )}
        </div>
      )}
    </li>
  );
}

/** Spells of one casting time: cantrips first, then by level; five rows, the rest one tap away. */
function Spells({ title, list, d }: Common & { title: string; list: SpellOption[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, 5);
  return (
    <div className="actions-spells">
      <h4>
        {title} <span className="muted">{list.length}</span>
      </h4>
      <ul className="actions-list">
        {shown.map((o) => (
          <SpellRowView key={o.row.name + o.row.source} o={o} d={d} />
        ))}
      </ul>
      {list.length > 5 && (
        <button type="button" className="btn ghost small" onClick={() => setAll((a) => !a)}>
          {all ? "Show fewer" : `Show all ${list.length}`}
        </button>
      )}
    </div>
  );
}

function SpellRowView({ o, d }: { o: SpellOption; d: Derived }) {
  const [open, setOpen] = useState(false);
  const s = o.row.spell!;
  const rolls = o.attack ? attackRolls(d, o.attack) : null;
  const how = s.attack ? `Spell attack ${o.attack?.bonus ?? ""}`.trim() : s.save ? `${s.save} save, DC ${o.row.saveDc}` : "";
  return (
    <li className={`actions-row ${o.ok ? "" : "off"} ${open ? "open" : ""}`}>
      <div className="actions-row-main">
        <button type="button" className="actions-row-name" aria-expanded={open} onClick={() => setOpen((x) => !x)}>
          <span className="actions-name">{o.row.name}</span>
          <span className="actions-src">
            {levelLabel(s.level)}
            {how ? ` · ${how}` : ""}
          </span>
        </button>
        <span className="actions-meta">
          {s.concentration && <span className="actions-tag">Concentration</span>}
          {o.tags.map((t) => (
            <span key={t} className="actions-tag warn">
              {t}
            </span>
          ))}
          {rolls?.hit && (
            <RollChip spec={rolls.hit} label={`Roll ${o.row.name} attack, ${o.attack!.bonus} to hit`}>
              {rolls.hitText} to hit
            </RollChip>
          )}
          {rolls?.damage && (
            <RollChip spec={rolls.damage} fire={rolls.fire} label={`Roll ${o.row.name} damage, ${rolls.damageText}`}>
              {rolls.damageText}
            </RollChip>
          )}
        </span>
      </div>
      {!o.ok && o.why && <p className="actions-why">{o.why}</p>}
      {open && (
        <div className="actions-detail">
          <p className="muted">
            {s.range} · {s.components} · {s.duration}
          </p>
          <p>{s.desc}</p>
        </div>
      )}
    </li>
  );
}
