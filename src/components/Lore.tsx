// The book's lore in three sizes (docs/lore-plan.md): a scene or quote you can cycle, chips that open one section a piece at a time,
// and folded rows for the Wiki. Nothing opens by itself. Colours come from tokens and `--class-color` / `--lore-tint`, so both skins work.
import { useRef, useState, type CSSProperties } from "react";
import { firstSentences, type Chip } from "../lore";
import { useSmoothHeight } from "./smooth";

/** The one line that says what this is about, with the book credit. */
export function LoreSpark({ text, credit, tint, image, icon }: { text: string; credit: string; tint?: string; image?: string; icon?: string }) {
  return (
    <figure className={`lore-scene ${image || icon ? "has-img" : ""}`} style={tint ? ({ "--lore-tint": tint } as CSSProperties) : undefined}>
      {image && <img className="lore-img" src={image} alt="" width={136} height={181} loading="lazy" draggable={false} />}
      {icon && (
        <span className="lore-img lore-icon" aria-hidden="true">
          <i style={{ "--m": `url(${icon})` } as CSSProperties} />
        </span>
      )}
      <div className="lore-scene-text">
        <blockquote>{text}</blockquote>
        <figcaption>
          <span>{credit}</span>
        </figcaption>
      </div>
    </figure>
  );
}

/** Chips (the book's section headings); one opens at a time with two sentences, and "Read more" shows the whole section. */
export function LoreStory({ title, chips, tint, bare }: { title?: string; chips: Chip[]; tint?: string; bare?: boolean }) {
  const [open, setOpen] = useState(-1);
  const [full, setFull] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useSmoothHeight(box);
  if (!chips.length) return null;
  const cur = open >= 0 ? chips[open] : null;
  return (
    <div ref={box} className={`lore-story ${bare ? "bare" : ""}`} style={tint ? ({ "--lore-tint": tint } as CSSProperties) : undefined}>
      {title && <div className="lore-story-head">{title}</div>}
      <div className="lore-chips" role="group" aria-label={title}>
        {chips.map((c, k) => (
          <button
            key={c.head}
            type="button"
            className={`lore-chip ${k === open ? "on" : ""}`}
            aria-expanded={k === open}
            onClick={() => (setOpen(k === open ? -1 : k), setFull(false))}
          >
            {c.head}
          </button>
        ))}
      </div>
      {cur && (
        <div className="lore-open">
          {(full ? cur.paras : [firstSentences(cur.paras[0], 2)]).map((p, k) => (
            <p key={k}>{p}</p>
          ))}
          {!full && (cur.paras.length > 1 || firstSentences(cur.paras[0], 2) !== cur.paras[0]) && (
            <button type="button" className="lore-more" onClick={() => setFull(true)}>
              Read more ›
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** The Wiki's folded rows: heading + first sentence as the teaser; one opens at a time and shows the whole section. */
export function LoreRows({ title, chips, credit }: { title: string; chips: Chip[]; credit?: string }) {
  const [open, setOpen] = useState(0);
  if (!chips.length) return null;
  return (
    <section className="lore-rows">
      <header>
        <h3>{title}</h3>
        {credit && <span className="muted">{credit}</span>}
      </header>
      {chips.map((c, k) => (
        <div key={c.head} className={`lore-row ${k === open ? "on" : ""}`}>
          <button type="button" aria-expanded={k === open} onClick={() => setOpen(k === open ? -1 : k)}>
            <span className="lore-row-arrow" aria-hidden="true">
              {k === open ? "▾" : "▸"}
            </span>
            <strong>{c.head}</strong>
            {k !== open && <span className="lore-row-teaser">{firstSentences(c.paras[0], 1)}</span>}
          </button>
          {k === open && (
            <div className="lore-row-body">
              {c.paras.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
