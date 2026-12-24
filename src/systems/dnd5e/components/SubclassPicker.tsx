// Choosing a subclass (Sorcerous Origin, Divine Domain, Otherworldly Patron…) with help for new
// players: one plain sentence on what the choice is, a beginner-friendly pick, a panel that shows what the hovered
// option gives you right now and what it changes on your sheet, and Aldric's strip ("Help me choose": two questions,
// his picks marked "Suits you"; data2014/subclassHelper.ts). Used at creation and in the level-up window.
import type { Character } from "../character";
import type { Derived } from "../derive";
import type { TabProps } from "../../types";
import { inBooks } from "../rules";
import { deriveWith, diffDerived } from "../preview";
import { ChangeList, PreviewHead, WithPreview, useHover } from "./Preview";
import { useState } from "react";
import { AldricStrip, AskAldric } from "../../../components/AldricStrip";
import { CLASS_QUESTIONS } from "../data2014/helper";
import { SUBCLASS_HELP, beginnerSub, matchSubclasses, questionsFor, subKey } from "../data2014/subclassHelper";
import { hoverOr } from "../../../pointer";

/** What the subclass choice means, in plain words. */
const WHAT: Record<string, string> = {
  cleric: "the god or ideal you serve",
  sorcerer: "where your magic comes from",
  warlock: "the being you made your pact with",
  paladin: "the oath you swore",
  druid: "the circle of druids you belong to",
  wizard: "the school of magic you master",
  bard: "the college that trained you",
  monk: "the tradition you follow",
};

/** Changing a subclass: only Tasha's has a rule for it (page 8, "Changing Your Subclass"). */
export const canChangeLater = (books: string[]) =>
  books.includes("TCE") ? "With your DM's OK, you can change it at a level that gives you a new subclass feature (Tasha's Cauldron of Everything, page 8). " : "";

/** `previewWith`: the sheet with a patch on this class (multiclassing: an added class's patch goes to its own picks). */
export function SubclassPicker({ c, d, set, books, previewWith }: TabProps<Character, Derived> & { previewWith?: (patch: Partial<Character>) => Derived }) {
  const CL = d.cls;
  const subs = CL.subclasses.filter((s) => inBooks(books, s.book));
  const { hover, bind } = useHover<string>();
  const patch = (id: string): Partial<Character> => {
    const s = subs.find((x) => x.id === id)!;
    return { subclass: id, subclassOption: "", subclassSkills: [], subclassCantrip: "", subclassPicks: [], ...(s.spell || CL.spell ? {} : { cantrips: [], prepared: [] }) };
  };
  const previewId = hover && hover !== c.subclass ? hover : null;
  const shownId = previewId ?? (c.subclass || null);
  const shown = subs.find((s) => s.id === shownId);
  const withPatch = previewWith ?? ((p: Partial<Character>) => deriveWith(c, p, books));
  const after = previewId ? withPatch(patch(previewId)) : c.subclass ? d : null;
  const before = previewId ? d : c.subclass ? withPatch({ subclass: "" }) : d;
  const what = WHAT[CL.id] ?? `your specialty as a ${CL.name.toLowerCase()}`;
  const level = c.level;
  const beginner = beginnerSub(CL.id);

  // Aldric: open by himself when he already knows something (the class answers, or earlier subclass answers).
  const helper = c.helper ?? {};
  const help = SUBCLASS_HELP[CL.id];
  // only the answers that lead to a subclass from the chosen books
  const shownQuestions = questionsFor(CL.id, subs.map((s) => s.id));
  const subAnswered = shownQuestions.some((x) => x.options.some((o) => o[0] === helper[subKey(CL.id, x.id)]));
  const [aldric, setAldric] = useState(() => !!help && (subAnswered || CLASS_QUESTIONS.some((x) => helper[x.id])));
  const matches = help && aldric ? matchSubclasses(CL.id, helper, subs.map((s) => s.id)) : [];
  const suits = new Set(matches.map((m) => m.id));
  const top = matches[0] && subs.find((s) => s.id === matches[0].id);
  const told = helper.track && matches.length && !subAnswered ? ` You told me you like ${helper.track === "simple" ? "it simple" : helper.track === "some" ? "a few choices" : "lots of options"}, so I’ve marked a few already.` : subAnswered || !shownQuestions.length ? "" : ` ${shownQuestions.length === 1 ? "One question" : "Two questions"} and I’ll mark the ones I’d pick.`;
  const aldricLine = (level > 1 ? `Level ${level}! Time to settle what kind of ${CL.name.toLowerCase()} you are.` : `${/^[aeiou]/i.test(CL.name) ? "An" : "A"} ${CL.name.toLowerCase()}, then. Next is ${what}.`) + told;

  const panel = shown ? (
    <div className="preview-card">
      <PreviewHead title={shown.name} previewing={!!previewId} />
      <p className="small-text plays">{shown.summary}</p>
      {beginner === shown.id && <p className="small-text tip-line">A good first pick: simple and strong.</p>}
      {(() => {
        const now = shown.features.filter((f) => f.level <= level);
        return now.length ? (
          <div className="sub-now">
            <span className="hero-label">What you get now</span>
            <ul>
              {now.map((f) => (
                <li key={f.name}>
                  <strong>{f.name}</strong>
                  {f.uses ? <span className="muted"> · {f.uses}</span> : null}
                  <span>{f.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null;
      })()}
      {shown.spells.some((g) => g.minLevel <= level) && (
        <p className="small-text">
          <span className="hero-label">Free spells </span>
          {shown.spells.filter((g) => g.minLevel <= level).map((g) => g.spell).join(", ")}
        </p>
      )}
      {shown.expanded && shown.expanded.some(([, l]) => l <= level) && (
        <p className="small-text">
          <span className="hero-label">Extra spells you can learn </span>
          {shown.expanded.filter(([, l]) => l <= level).map(([n]) => n).join(", ")}
        </p>
      )}
      {shown.options && (
        <p className="small-text">
          <span className="hero-label">{shown.optionLabel ?? "Option"} </span>
          you'll pick one: {shown.options.slice(0, 4).map((o) => o.name.split(" (")[0]).join(", ")}
          {shown.options.length > 4 ? "…" : ""}
        </p>
      )}
      {after && (
        <>
          <span className="hero-label">On your sheet</span>
          <ChangeList lines={diffDerived(before, after)} empty="No change to your numbers; its powers are listed above." />
        </>
      )}
    </div>
  ) : (
    <div className="preview-card">
      <PreviewHead title={CL.subclassLabel} previewing={false} empty />
      <p className="small-text">{hoverOr("Hover an option to see what it gives you and how it changes your character.", "Tap an option to pick it and see what it gives you and how it changes your character.")}</p>
    </div>
  );

  return (
    <>
      <p className="choice-intro">
        Your {CL.subclassLabel.toLowerCase()} is {what}. It gives you powers now and more as you level up, and it stays with you. {canChangeLater(books)}{hoverOr("Hover one to see what it gives you.", "Tap one to pick it and see what it gives you.")}
      </p>
      {help &&
        (aldric ? (
          <AldricStrip
            line={aldricLine}
            questions={shownQuestions}
            answer={(id) => helper[subKey(CL.id, id)]}
            onAnswer={(id, v) => {
              const next = { ...helper };
              if (v) next[subKey(CL.id, id)] = v;
              else delete next[subKey(CL.id, id)];
              set({ helper: next });
            }}
            onHide={() => setAldric(false)}
            pick={top ? { name: top.name, reason: matches[0].reason, chosen: c.subclass === top.id, onChoose: () => set(patch(top.id)) } : undefined}
          />
        ) : (
          <div className="aldric-row">
            <AskAldric onClick={() => setAldric(true)} />
          </div>
        ))}
      <WithPreview panel={panel}>
        <div className="option-grid">
          {subs.map((s) => (
            <button type="button" key={s.id} className={`option ${c.subclass === s.id ? "on" : ""}`} onClick={() => s.id !== c.subclass && set(patch(s.id))} aria-pressed={c.subclass === s.id} {...bind(s.id)}>
              <strong>
                {s.name} {s.book !== "PHB14" && s.book !== "PHB24" && <span className="pill">{s.book}</span>}
                {beginner === s.id && <span className="fit-tag">Beginner-friendly</span>}
                {suits.has(s.id) && <span className="fit-tag">Suits you</span>}
              </strong>
              <span>{s.summary}</span>
            </button>
          ))}
        </div>
      </WithPreview>
    </>
  );
}
