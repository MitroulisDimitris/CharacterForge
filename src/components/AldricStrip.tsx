// Aldric's short strip ("Help me choose", docs/choose-helper-plan.md): his face, one line, two questions as chip rows
// (one tap each, tap again to undo) and his pick with a "Choose" button. Used where the full tavern scene would be too
// much: the subclass picker (creation and level-up), next the race step. Styles: .aldric-* in src/styles/creation.css.
// The full scene for the class step is systems/dnd5e/components/Innkeeper.tsx.

export interface StripQuestion {
  id: string;
  line: string;
  /** [answer id, chip label, …] */
  options: [string, string, ...string[]][];
}

export const aldricFace = () => `${import.meta.env.BASE_URL}innkeeper/face.webp`;

/** "Not sure? Ask Aldric": the button that opens the talk or the strip. */
export function AskAldric({ again, onClick }: { again?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="aldric-ask" onClick={onClick}>
      <img src={aldricFace()} alt="" width={34} height={34} />
      {again ? "Talk to Aldric again" : "Not sure? Ask Aldric"}
    </button>
  );
}

export function AldricStrip({
  line,
  questions,
  answer,
  onAnswer,
  onHide,
  pick,
}: {
  line: string;
  questions: StripQuestion[];
  /** The current answer to a question. */
  answer: (id: string) => string | undefined;
  /** A tap: the answer, or undefined when the chosen chip is tapped again. */
  onAnswer: (id: string, value: string | undefined) => void;
  onHide: () => void;
  /** His top pick, once anything is answered. */
  pick?: { name: string; reason: string; chosen: boolean; onChoose: () => void };
}) {
  return (
    <section className="aldric-strip" aria-label="Aldric helps you choose">
      <img className="aldric-face" src={aldricFace()} alt="" width={56} height={56} />
      <div className="aldric-body">
        <p className="aldric-says">
          <span className="aldric-name">Aldric</span> {line}
        </p>
        {questions.map((q) => (
          <div key={q.id} className="aldric-q" role="group" aria-label={q.line}>
            <span className="aldric-q-line">{q.line}</span>
            <div className="aldric-chips">
              {q.options.map(([id, label]) => {
                const on = answer(q.id) === id;
                return (
                  <button key={id} type="button" className={`aldric-chip ${on ? "on" : ""}`} aria-pressed={on} onClick={() => onAnswer(q.id, on ? undefined : id)}>
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {pick && (
          <div className="aldric-pick">
            <span>
              {pick.chosen ? "Good choice: " : "I’d pick "}
              <strong>{pick.name}</strong>. Suits you: {pick.reason}.
            </span>
            {!pick.chosen && (
              <button type="button" className="btn" onClick={pick.onChoose}>
                Choose {pick.name}
              </button>
            )}
          </div>
        )}
      </div>
      <button type="button" className="aldric-x" aria-label="Hide Aldric" onClick={onHide}>
        <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
          <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
    </section>
  );
}
