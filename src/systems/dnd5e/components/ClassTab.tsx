import { mod } from "../data/core";
import type { ClassDef } from "../data/classes";
import type { Character } from "../character";
import type { Derived } from "../derive";
import { inBooks } from "../rules";
import type { TabProps } from "../../types";
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { CLASS_PROFILES, STRENGTH_AXES } from "../data2014/profiles";
import { PreviewHead, WithPreview, useHover } from "./Preview";
import { Radar } from "../../../components/Radar";
import { Card } from "../../../components/ui";
import { bookPage, chipsOf, classIcon, loreOfClass, sparkText, useLore } from "../../../lore";
import { LoreSpark, LoreStory } from "../../../components/Lore";
import { ClassCards, classDerived } from "./ClassCards";
import { deriveCharacter } from "../derive";
import { asClass, classOrderOf, classPatch } from "../multiclass";
import { LazyScreen, lazyNamed } from "../../../lazy";
import { AskAldric } from "../../../components/AldricStrip";
import { useDice } from "../../../components/Dice";
import { usePlaySettings } from "../../../playSettings";
import { CLASS_QUESTIONS, matchClasses, type HelperAnswers } from "../data2014/helper";

const Innkeeper = lazyNamed(() => import("./Innkeeper"), "Innkeeper");

/** Everything a class choice resets (picks that belong to the old class). */
export const classResetPatch = (cls: ClassDef, level: number): Partial<Character> => ({
  cls: cls.id,
  subclass: "",
  subclassOption: "",
  classSkills: [],
  cantrips: [],
  prepared: [],
  spellbook: [],
  metamagic: [],
  fightingStyle: "",
  expertise: [],
  favoredEnemy: "",
  favoredTerrain: "",
  favoredEnemy2: "",
  favoredTerrain2: "",
  favoredTerrain3: "",
  favoredEnemy3: "",
  fightingStyle2: "",
  deftExpertise: "",
  classTools: [],
  subclassSkills: [],
  subclassCantrip: "",
  subclassPicks: [],
  invocations: [],
  pactBoon: "",
  tomeCantrips: [],
  infusions: [],
  styleCantrips: [],
  secrets: [],
  arcanum: [],
  spellMastery: [],
  signatureSpells: [],
  equipPicks: {},
  level: Math.min(level, cls.maxLevel),
});

/** A class's strengths chart and key facts (the preview panel on PC, inline under the picked class on phones). */
function ClassProfileCard({ k, previewing, small, onDone }: { k: ClassDef; previewing: boolean; small?: boolean; onDone?: () => void }) {
  const prof = CLASS_PROFILES[k.id];
  const lore = loreOfClass(useLore(), k.id);
  if (!prof) return null;
  const best = STRENGTH_AXES.map((n, i) => [n, prof.strengths[i]] as const)
    .sort((x, y) => y[1] - x[1])
    .slice(0, 2);
  const second = [...prof.strengths].sort((x, y) => y - x)[1];
  return (
    <div className={`preview-card ${small ? "cls-inline" : ""}`} style={{ "--class-color": prof.color } as CSSProperties}>
      {!small && <PreviewHead title={k.name} previewing={previewing} />}
      {lore && <LoreSpark key={`spark-${k.id}`} text={sparkText(lore)} credit={bookPage(lore)} icon={classIcon(k.id)} />}
      {!small && lore && <LoreStory key={`story-${k.id}`} title={`Meet the ${k.name}`} chips={chipsOf(lore)} />}
      <Radar
        axes={[...STRENGTH_AXES]}
        values={prof.strengths}
        max={10}
        color={prof.color}
        width={small ? 270 : 380}
        height={small ? 220 : 310}
        ariaLabel={`${k.name} strengths: ${STRENGTH_AXES.map((n, i) => `${n} ${prof.strengths[i]}`).join(", ")}`}
        label={(i) => (
          <>
            <div className={`radar-num big ${prof.strengths[i] >= second && prof.strengths[i] > 0 ? "strong" : ""}`}>{prof.strengths[i]}</div>
            <div className="radar-axis">{STRENGTH_AXES[i]}</div>
          </>
        )}
      />
      <div className="chip-row">
        <span className="muted small-text">Best at</span>
        {best.map(([n]) => (
          <span key={n} className="best-chip">
            {n}
          </span>
        ))}
      </div>
      <p className="small-text">{prof.plays}</p>
      <div className="mini-stats">
        <div>
          <span>Hit die</span>
          <strong>d{k.hitDie}</strong>
        </div>
        <div>
          <span>Main ability</span>
          <strong>{k.recommended[0]}</strong>
        </div>
        <div>
          <span>For beginners</span>
          <strong className={`easy-${prof.beginner.toLowerCase()}`}>{prof.beginner}</strong>
        </div>
      </div>
      {small ? (
        <button type="button" className="btn primary cls-done" onClick={onDone}>
          Continue with {k.name}
        </button>
      ) : (
        <span className="muted tiny-text">A rough guide to each class's strengths, not a rule.</span>
      )}
    </div>
  );
}

/**
 * Class picker (2014): one card per class, with its role in plain words.
 * PC: a preview panel beside the cards. Phones (user, 2026-11-17): one tap picks a class and opens
 * its chart under it; "Continue with …" (or coming back with a class chosen) folds the list to one line.
 */
export function ClassPicker({ c, d, set, books }: TabProps<Character, Derived>) {
  const classes = d.rules.classes.filter((k) => inBooks(books, k.book));
  const { hover, bind } = useHover<string>();
  const shownId = hover ?? c.cls;
  const shown = classes.find((k) => k.id === shownId) ?? classes[0];
  const picked = classes.find((k) => k.id === c.cls);
  const [browsing, setBrowsing] = useState(!picked);
  const [details, setDetails] = useState(true);
  const top = useRef<HTMLDivElement>(null);
  const folded = !!picked && !browsing;
  // "Help me choose": Aldric's answers are saved on the character (reopening goes straight to the matches, and the
  // subclass helper at level-up reuses them).
  const answers: HelperAnswers = Object.fromEntries(CLASS_QUESTIONS.map((x) => [x.id, c.helper?.[x.id]]).filter(([, v]) => v));
  const setAnswers = (a: HelperAnswers) => set({ helper: { ...c.helper, ...a } });
  const [talking, setTalking] = useState(false);
  const [marked, setMarked] = useState(() => Object.keys(answers).length > 0);
  const suits = marked && Object.keys(answers).length ? new Set(matchClasses(answers, classes.map((k) => k.id)).map((m) => m.id)) : null;
  const done = () => {
    setBrowsing(false);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  return (
    <div ref={top} className="class-picker">
      {picked && folded && (
        <div className="cls-folded" style={{ "--class-color": CLASS_PROFILES[picked.id]?.color } as CSSProperties}>
          <span className="cls-dot" aria-hidden="true" />
          <div>
            <span className="hero-label">Your class</span>
            <strong>
              {picked.name}{" "}
              <span className="cls-folded-sub">
                d{picked.hitDie} · {picked.recommended[0]}
              </span>
            </strong>
          </div>
          <button type="button" className="btn ghost" onClick={() => (setBrowsing(true), setDetails(false))}>
            Change
          </button>
        </div>
      )}
      {!folded && (
        <div className="aldric-row">
          <AskAldric again={!!suits} onClick={() => setTalking(true)} />
          {suits && (
            <button type="button" className="btn ghost aldric-hide" onClick={() => setMarked(false)}>
              Hide his picks
            </button>
          )}
        </div>
      )}
      {talking && (
        <LazyScreen inline fallback={null}>
          <Innkeeper
            classes={classes}
            answers={answers}
            onAnswers={(a) => (setAnswers(a), setMarked(true))}
            onClose={() => setTalking(false)}
            onChoose={(id) => {
              const k = classes.find((x) => x.id === id);
              if (k && k.id !== c.cls) set(classResetPatch(k, c.level));
              setTalking(false);
              setBrowsing(true);
              setDetails(true);
            }}
          />
        </LazyScreen>
      )}
      <WithPreview panel={<ClassProfileCard k={shown} previewing={!picked || (!!hover && hover !== c.cls)} />}>
        <div className={`option-grid compact-classes ${folded ? "folded" : ""}`}>
          {classes.map((k) => {
            const kp = CLASS_PROFILES[k.id];
            const on = c.cls === k.id;
            return (
              <Fragment key={k.id}>
                <button
                  type="button"
                  className={`option ${on ? "on" : ""}`}
                  aria-pressed={on}
                  style={kp ? ({ "--class-color": kp.color } as CSSProperties) : undefined}
                  onClick={() => {
                    if (on) setDetails((x) => !x);
                    else {
                      set(classResetPatch(k, c.level));
                      setDetails(true);
                    }
                  }}
                  {...bind(k.id)}
                >
                  <strong>
                    {k.name} <span className="pill">d{k.hitDie}</span>
                    {k.book !== "PHB14" && <span className="pill">{k.book}</span>}
                    {suits?.has(k.id) && <span className="fit-tag">Suits you</span>}
                  </strong>
                  <span>{k.summary}</span>
                  <small className="muted">
                    Main ability: {k.primary}
                    {k.spell ? ` · Spells from level ${k.spell.startLevel}` : " · No spells"}
                  </small>
                </button>
                {on && details && <ClassProfileCard k={k} previewing={false} small onDone={done} />}
              </Fragment>
            );
          })}
        </div>
      </WithPreview>
    </div>
  );
}

export function ClassTab(props: TabProps<Character, Derived>) {
  const { c, d, set } = props;
  const CL = d.cls;
  const is2014 = c.edition === "2014";
  const conMod = mod(d.scores.CON);
  // multiclassing: each level after the 1st uses the die of the class it went to
  const multi = d.classes.length > 1;
  const order = multi ? classOrderOf(c) : [];
  const dieAt = (l: number) => (multi ? (d.classes.find((k) => k.id === order[l - 1])?.def.hitDie ?? CL.hitDie) : CL.hitDie);
  const nameAt = (l: number) => (multi ? ` · ${d.classes.find((k) => k.id === order[l - 1])?.def.name ?? ""}` : "");
  const avgHp = CL.hitDie / 2 + 1;
  const dice = useDice();
  const rolling = usePlaySettings().hp === "roll";
  // the dice land about a second later: the result goes to the newest state, and nowhere once this page is closed
  const latest = useRef<typeof props | null>(props);
  latest.current = props;
  useEffect(() => () => void (latest.current = null), []);
  const setHpRoll = (l: number, v: number) => {
    const now = latest.current;
    if (!now) return;
    const rolls = Array.from({ length: now.c.level - 1 }, (_, i) => now.c.hpRolls[i] ?? 0);
    rolls[l - 2] = v;
    now.set({ hpRolls: rolls });
  };
  const picker = is2014 && c.level === 1 && (
    <Card todo="class" title="Class" aside={<span className="muted">Changing it clears your class choices</span>}>
      <ClassPicker {...props} />
      <p className="credits muted">Class icons: Delapouite and Lorc, game-icons.net (CC BY 3.0).</p>
    </Card>
  );
  // Nothing else until a class is picked: the engine falls back to a stand-in class, whose subclasses and hit points
  // would look like choices to make (phone tour 2026-12-10).
  if (is2014 && !d.rules.classes.some((k) => k.id === c.cls)) return <div className="stack">{picker}</div>;

  return (
    <div className="stack">
      {/* The class is picked at level 1; past that, changing it would mean multiclassing (not supported). */}
      {picker}

      {d.classes.length > 1 ? (
        d.classes.map((k) => {
          const view = asClass(c, k.id);
          return (
            <section key={k.id} className="stack class-part" aria-label={`${k.def.name} ${k.level}`}>
              <ClassCards
                {...props}
                c={view}
                d={classDerived(d, k)}
                set={(p) => set(classPatch(c, k.id, p))}
                sec={(x) => (k.first ? x : `${k.id}-${x}`)}
                first={k.first}
                multi
                whole={d}
                previewWith={(p) => {
                  const nd = deriveCharacter({ ...c, ...classPatch(c, k.id, p) }, props.books);
                  return classDerived(nd, nd.classes.find((x) => x.id === k.id) ?? k);
                }}
              />
            </section>
          );
        })
      ) : (
        <ClassCards {...props} sec={(x) => x} first multi={false} whole={d} />
      )}

      <Card todo="hit-points" title="Hit Points" aside={<strong className="hp-total">{d.hpMax} HP</strong>}>
        <p className="muted">
          At level 1 you get the maximum of your hit die ({CL.hitDie}) plus your Constitution modifier.
          {multi
            ? " Each later level adds the average of the hit die of the class it went to, plus CON. If you'd rather roll, enter the roll for that level."
            : c.level > 1
              ? ` Each later level adds the average (${avgHp}) plus CON. If you'd rather roll, enter the roll for that level.`
              : ` Each later level adds the average (${avgHp}) plus CON, unless you choose to roll it when you level up.`}
        </p>
        <div className="hp-rows">
          <div className="hp-row">
            <span>Level 1{nameAt(1)}</span>
            <span className="muted">{CL.hitDie} (max)</span>
            <span>
              {CL.hitDie} {conMod >= 0 ? "+" : "−"} {Math.abs(conMod)} CON
            </span>
          </div>
          {Array.from({ length: c.level - 1 }, (_, i) => i + 2).map((l) => {
            const die = dieAt(l);
            const avg = die / 2 + 1;
            const rolled = d.hpRolled[l - 2];
            const setRoll = (v: number) => setHpRoll(l, v);
            return (
              <div className="hp-row" key={l}>
                <span>
                  Level {l}
                  {nameAt(l)}
                </span>
                {rolled ? (
                  <span className="hp-roll">
                    <input
                      type="number"
                      min={1}
                      max={die}
                      value={c.hpRolls[l - 2]}
                      aria-label={`Hit die roll for level ${l}`}
                      onChange={(e) => setRoll(Math.min(die, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
                    />
                    <button type="button" className="link" onClick={() => setRoll(0)}>
                      Use the average
                    </button>
                  </span>
                ) : (
                  <span className="hp-roll">
                    <span className="muted">
                      {avg} (average{multi ? ` of a d${die}` : ""})
                    </span>
                    {rolling && dice && (
                      <button
                        type="button"
                        className="btn small"
                        onClick={() => dice.roll({ label: `Hit points, level ${l}`, kind: "free", groups: [{ n: 1, sides: die }], tone: "player", onDone: (_r, faces) => setRoll(faces[0]) })}
                      >
                        Roll a d{die}
                      </button>
                    )}
                    <button type="button" className="link" onClick={() => setRoll(avg)}>
                      I rolled instead
                    </button>
                  </span>
                )}
                <span>
                  {d.hpPerLevel[l - 2]} {conMod >= 0 ? "+" : "−"} {Math.abs(conMod)} CON
                </span>
              </div>
            );
          })}
          {d.hpExtras.map((x) => (
            <div className="hp-row extra" key={x}>
              <span>{x}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

