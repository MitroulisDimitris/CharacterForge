// Aldric the innkeeper asks four questions and suggests 2–3 classes ("Help me choose", docs/choose-helper-plan.md).
// Loads on demand from ClassPicker (lazyNamed), with its styles src/innkeeper.css and its pictures public/innkeeper/.
// Copied from the mockup canvas "Help me choose — the innkeeper" (boards Main / Phone, motion option 1 without the
// talking + option 2): the painting is cut in layers (bar behind him, him, the counter in front, closed eyelids), so he
// breathes, blinks and nods, the bar drifts behind him and shifts against him with the mouse (depth), under flickering
// lantern light and drifting dust. His line types out; the full line is there for screen readers from the start.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ALDRIC_LINES, CLASS_QUESTIONS, matchClasses, type HelperAnswers } from "../data2014/helper";
import { CLASS_PROFILES } from "../data2014/profiles";
import "../../../innkeeper.css";

const img = (name: string) => `${import.meta.env.BASE_URL}innkeeper/${name}.webp`;
const LAYERS = ["bg", "counter", "him", "lids"];
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = () => typeof matchMedia === "function" && matchMedia("(hover: hover) and (pointer: fine)").matches;

/** Dust in the lantern light: fixed spots (the same every time), each drifting up on its own clock. */
const MOTES = Array.from({ length: 16 }, (_, n) => {
  const r = (k: number) => {
    const x = Math.sin((n + 1) * 12.9898 + k * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const t = 9 + r(1) * 7;
  const size = 2 + Math.round(r(7) * 2);
  return {
    left: `${(8 + r(2) * 84).toFixed(1)}%`,
    top: `${(35 + r(3) * 60).toFixed(1)}%`,
    width: size,
    height: size,
    animation: `ik-mote${"LRS"[n % 3]} ${t.toFixed(1)}s linear ${(-r(4) * t).toFixed(1)}s infinite`,
  } satisfies CSSProperties;
});

type Stage = "intro" | "q" | "results";

export function Innkeeper({
  classes,
  answers,
  onAnswers,
  onChoose,
  onClose,
}: {
  /** The classes allowed by the character's books, in the list's order. */
  classes: { id: string; name: string }[];
  answers: HelperAnswers;
  onAnswers: (a: HelperAnswers) => void;
  onChoose: (id: string) => void;
  /** Closes the talk; the matches stay marked in the list. */
  onClose: () => void;
}) {
  const answered = Object.keys(answers).length > 0;
  const [stage, setStage] = useState<Stage>(answered ? "results" : "intro");
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState(0);
  const [beat, setBeat] = useState(0);
  const [ready, setReady] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const raf = useRef(0);

  const q = CLASS_QUESTIONS[Math.min(i, CLASS_QUESTIONS.length - 1)];
  const line = stage === "q" ? q.line : ALDRIC_LINES[stage];
  const matches = useMemo(() => matchClasses(answers, classes.map((k) => k.id)), [answers, classes]);
  const nameOf = (id: string) => classes.find((k) => k.id === id)?.name ?? id;

  // Hold the dark frame until all four pictures are decoded, so he never pops in over the bar mid-fade.
  useEffect(() => {
    let live = true;
    const done = () => live && setReady(true);
    Promise.all(
      LAYERS.map((n) => {
        const im = new Image();
        im.src = img(n);
        return im.decode().catch(() => {});
      }),
    ).then(done);
    const slow = setTimeout(done, 5000); // a slow connection: start anyway
    return () => {
      live = false;
      clearTimeout(slow);
    };
  }, []);

  // His line types out (two letters every 28 ms) after a short pause; a new line comes with a small nod.
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (reducedMotion()) {
      setTyped(9999);
      return;
    }
    // (compared, not counted: StrictMode runs this twice for the same line)
    const nod = shown.current !== null && shown.current !== line;
    shown.current = line;
    setTyped(0);
    if (nod) setBeat((b) => b + 1);
    let tm = 0;
    const td = setTimeout(
      () => {
        tm = window.setInterval(() => setTyped((t) => (t + 2 >= line.length ? (clearInterval(tm), 9999) : t + 2)), 28);
      },
      nod ? 250 : 1100,
    );
    return () => {
      clearTimeout(td);
      clearInterval(tm);
    };
  }, [ready, line]);

  // Keyboard: Escape closes; focus starts in the dialog and moves to the new buttons on each question.
  useEffect(() => {
    box.current?.querySelector<HTMLButtonElement>(".ik-talkside button.btn, .ik-chip")?.focus({ preventScroll: true });
  }, [stage, i]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // Depth: the bar moves one way and he moves the other with the mouse (computers only; written straight to CSS
  // variables so the dialog doesn't re-render on every move).
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !finePointer()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    const py = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      scene.current?.style.setProperty("--px", px.toFixed(3));
      scene.current?.style.setProperty("--py", py.toFixed(3));
    });
  };
  const leave = () => {
    scene.current?.style.setProperty("--px", "0");
    scene.current?.style.setProperty("--py", "0");
  };

  // Past the last question: his picks, or (everything skipped) back to the start, since there's nothing to go on.
  const go = (next: number, any = answered) => (next < CLASS_QUESTIONS.length ? setI(next) : any ? setStage("results") : (setStage("intro"), setI(0)));
  const pick = (id: string) => {
    onAnswers({ ...answers, [q.id]: id });
    go(i + 1, true);
  };

  return (
    <div className="modal-backdrop ik-backdrop" role="dialog" aria-modal="true" aria-label="Aldric helps you choose a class" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="ik-box" ref={box}>
        <div className="ik-scene" ref={scene} onPointerMove={move} onPointerLeave={leave} aria-hidden="true">
          <div className={ready ? "ik-enter" : "ik-dark"}>
            <div className="ik-far">
              <div className="ik-bgdrift">
                <img className="ik-layer" src={img("bg")} alt="" />
              </div>
            </div>
            <div className="ik-near">
              <img className="ik-layer" src={img("counter")} alt="" />
              <div className="ik-breathe">
                <div className={beat % 2 ? "ik-nodB" : "ik-nodA"}>
                  <img className="ik-layer" src={img("him")} alt="" />
                  <img className="ik-layer ik-lids" src={img("lids")} alt="" />
                </div>
              </div>
            </div>
          </div>
          <div className="ik-light ik-la" />
          <div className="ik-light ik-lb" />
          <div className="ik-vig" />
          {MOTES.map((s, n) => (
            <div key={n} className="ik-mote" style={s} />
          ))}
          <div className="ik-sign">The Wayward Lantern</div>
        </div>

        <div className="ik-talkside">
          <div className="ik-spill" />
          <div className="ik-head">
            <span className="ik-name">Aldric</span>
            <span className="ik-role">innkeeper, once an adventurer</span>
            <span className="ik-grow" />
            {stage === "q" && (
              <span className="ik-dots" role="img" aria-label={`Question ${i + 1} of ${CLASS_QUESTIONS.length}`}>
                {CLASS_QUESTIONS.map((x, n) => (
                  <span key={x.id} className={n < i ? "done" : n === i ? "now" : ""} />
                ))}
              </span>
            )}
            <button type="button" className="ik-close" aria-label="Close" onClick={onClose}>
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <p className="ik-line">
            <span className="sr-only" aria-live="polite">
              {line}
            </span>
            <span aria-hidden="true">{line.slice(0, typed)}</span>
            <span aria-hidden="true" className="ik-rest">
              {line.slice(typed)}
            </span>
          </p>

          {stage === "intro" && (
            <div className="ik-foot">
              <span className="muted">Four questions, one tap each. Skip any you like.</span>
              <div className="ik-actions">
                <button type="button" className="btn primary" onClick={() => (setStage("q"), setI(0))}>
                  Ask away
                </button>
                <button type="button" className="btn ghost" onClick={onClose}>
                  I’ll look myself
                </button>
              </div>
            </div>
          )}

          {stage === "q" && (
            <>
              <div className={`ik-options ${beat % 2 ? "ik-upB" : "ik-upA"}`} key={i}>
                {q.options.map(([id, label]) => (
                  <button key={id} type="button" className={`ik-chip ${answers[q.id] === id ? "on" : ""}`} aria-pressed={answers[q.id] === id} onClick={() => pick(id)}>
                    <span className="ik-mark" aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
              <div className="ik-actions ik-foot">
                <button type="button" className="btn ghost" onClick={() => (i === 0 ? setStage("intro") : setI(i - 1))}>
                  Back
                </button>
                <button type="button" className="btn ghost" onClick={() => go(i + 1)}>
                  Skip this one
                </button>
                <span className="ik-grow" />
                {answered && (
                  <button type="button" className="btn ghost ik-gold" onClick={() => setStage("results")}>
                    Show my matches now
                  </button>
                )}
              </div>
            </>
          )}

          {stage === "results" && (
            <>
              <div className={`ik-matches ${beat % 2 ? "ik-upB" : "ik-upA"}`}>
                {matches.map((m) => (
                  <div key={m.id} className="ik-match" style={{ "--class-color": CLASS_PROFILES[m.id]?.color } as CSSProperties}>
                    <div>
                      <strong>{nameOf(m.id)}</strong>
                      <span className="muted small-text">{CLASS_PROFILES[m.id]?.beginner ?? "Medium"} to play</span>
                    </div>
                    <p>“{m.quip}”</p>
                    <p className="muted small-text">Suits you: {m.reason}</p>
                    <button type="button" className="btn" onClick={() => onChoose(m.id)}>
                      Choose {nameOf(m.id)}
                    </button>
                  </div>
                ))}
              </div>
              <div className="ik-actions ik-foot">
                <button type="button" className="btn ghost" onClick={() => (setStage("q"), setI(0))}>
                  Change my answers
                </button>
                <span className="ik-grow" />
                <button type="button" className="btn ghost ik-gold" onClick={onClose}>
                  See all {classes.length} classes, matches marked
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
