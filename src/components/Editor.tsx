import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { setState as setFeedbackState } from "../trail";
import { getSystem } from "../systems/registry";
import { bookName, type BaseCharacter, type Warning } from "../systems/types";
import { downloadBlob, exportJson, fileSafe, type StoredCharacter, type Theme } from "../storage";
import { Brand, SkinPicker } from "./Brand";
import { TodoBox } from "./TodoBox";
import { buildTodos, flashSection, type Todo } from "../todo";
import { LevelChangeDialog, openUnlocks } from "./LevelChange";
import { BooksDialog, hasOptionalBooks } from "./BookChecklist";
import { classColor, Crest, MoreMenu, SideToggle } from "./Hero";
import { Embers } from "./Embers";
import { useCascade } from "../alive";
import { moodOf } from "../mood";
import { currentHp } from "../live";
import { LevelArrow } from "./HoverBits";
import { CameraIcon, PortraitDialog } from "./Portrait";
import { SheetTab, SHEET_TAB } from "./SheetTab";
import { PlayHp } from "./InPlay";
import { RollScope } from "./Dice";
import { JustChanged } from "./JustChanged";
import { VersionPicker, VersionStrip, type VersionsProp } from "./Versions";
import { skinOf } from "../skins";
import { featsWord } from "../sessions";
import type { SaveState } from "../App";
import { LazyScreen } from "../lazy";

/** The Progression tab (when the rule set has one): the class as a tree, where level-ups play. */
const PROGRESS_TAB = "progression";

const SAVE_TEXT: Record<SaveState, string> = {
  saved: "Saved to your account",
  saving: "Saving…",
  error: "Not saved yet: can't reach the server. Retrying…",
};

export function Editor({
  rec,
  theme,
  save,
  onTheme,
  onUpdate,
  onBack,
  levelReady,
  onKeepLevel,
  versions,
  bonusFeatRules,
  multiclassOff,
}: {
  /** One of the character's sessions doesn't allow multiclassing: its name (level-up offers only the classes it has). */
  multiclassOff?: string;
  /** Bonus feats each of the character's sessions gives (user, 2026-12-04): fewer = a to-do, more = a note. */
  bonusFeatRules?: { session: string; allowed: number }[];
  rec: StoredCharacter;
  theme: Theme;
  save: SaveState;
  onTheme: (t: Theme) => void;
  onUpdate: (patch: Partial<StoredCharacter>) => void;
  onBack: () => void;
  /** A level one of the character's sessions asks for: a DM's award, or the session's level when joining. */
  levelReady?: { level: number; session: string } | null;
  /** "Keep level N" on a suggestion to lower the level. */
  onKeepLevel?: () => void;
  /** Per-session versions of this character, when it has any (components/Versions.tsx). */
  versions?: VersionsProp;
}) {
  const system = getSystem(rec.system)!;
  const [char, setChar] = useState<BaseCharacter>(() => system.normalize(rec.data));
  const [tab, setTab] = useState(SHEET_TAB);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pending, setPending] = useState<string[]>(rec.pending ?? []);
  const [booksOpen, setBooksOpen] = useState(false);
  const [sideOpen, setSideOpen] = useState(false);
  const [portraitOpen, setPortraitOpen] = useState(false);
  const [dialog, setDialog] = useState<{ kind: "change"; target: number } | { kind: "resume"; ids: string[] } | null>(null);
  /** The level when the open level-change dialog started (a level-up is celebrated on the tree once it closes). */
  const dialogFrom = useRef(0);
  const [celebrate, setCelebrate] = useState<{ level: number; n: number } | null>(null);
  const charRef = useRef(char);
  charRef.current = char;
  const changeLevel = (target: number) => {
    dialogFrom.current = char.level;
    setDialog({ kind: "change", target });
  };
  const closeDialog = () => {
    const was = dialog?.kind === "change" ? dialogFrom.current : 0;
    setDialog(null);
    const now = charRef.current.level;
    if (system.Progress && was && now > was) {
      setTab(PROGRESS_TAB);
      setCelebrate((c) => ({ level: now, n: (c?.n ?? 0) + 1 }));
    }
  };
  const openTab = (t: string) => {
    setTab(t);
    if (t !== PROGRESS_TAB) setCelebrate(null);
  };
  const d = useMemo(() => system.derive(char, rec.books), [system, char, rec.books]);

  const set = (patch: Partial<BaseCharacter>) => {
    const next = { ...char, ...patch };
    setChar(next);
    onUpdate({ data: next });
  };

  const commitFromDialog = (next: BaseCharacter, nextPending: string[]) => {
    charRef.current = next;
    setChar(next);
    setPending(nextPending);
    onUpdate({ data: next, pending: nextPending });
  };

  // What feedback sends about the open character (same as a JSON export, plus what's shown).
  useEffect(() => {
    setFeedbackState("character", {
      id: rec.id,
      system: rec.system,
      books: rec.books,
      level: char.level,
      tab,
      pending,
      warnings: (d.warnings as Warning[]).map((w) => `[${w.level}] ${w.text}`),
      data: char,
    });
    return () => setFeedbackState("character", undefined);
  }, [rec.id, rec.system, rec.books, char, pending, tab, d]);

  const waiting = useMemo(() => openUnlocks(system, char, rec.books, pending), [system, char, rec.books, pending]);
  const todoWarnings = useMemo(() => {
    const base = d.warnings as Warning[];
    const count = system.bonusFeats?.(char);
    if (!count || !bonusFeatRules?.length) return base;
    const extra: Warning[] = [];
    const short = bonusFeatRules.filter((r) => r.allowed > count.chosen).sort((a, b) => b.allowed - a.allowed)[0];
    if (short)
      extra.push({ level: "warn", tab: "abilities", section: "bonus-feats", text: `Bonus feats: choose ${short.allowed - count.chosen} more (${count.chosen} of ${short.allowed}, ${short.session}).` });
    for (const r of bonusFeatRules)
      if (count.slots > r.allowed) extra.push({ level: "info", tab: "abilities", section: "bonus-feats", text: `${r.session} gives ${featsWord(r.allowed)}; this character has ${count.slots}.` });
    return [...(short ? base.filter((w) => !w.text.startsWith("Bonus feats: choose")) : base), ...extra];
  }, [d, system, char, bonusFeatRules]);
  const { todos, notes } = useMemo(() => buildTodos(todoWarnings, waiting), [todoWarnings, waiting]);

  // Clicking a to-do: open its tab, then scroll to the section and make it glow.
  const bodyRef = useRef<HTMLDivElement>(null);
  // The Progression tab has its own entrance (the tree grows).
  useCascade(bodyRef, tab === PROGRESS_TAB ? null : tab);
  const [flash, setFlash] = useState<{ section?: string; words: string[]; n: number } | null>(null);
  useEffect(() => {
    if (!flash) return;
    // One glow per click: forget the request once it has run, so later tab switches don't repeat it.
    const t = window.setTimeout(() => {
      flashSection(bodyRef.current, flash.section, flash.words);
      setFlash(null);
    }, 60);
    return () => window.clearTimeout(t);
  }, [flash]);
  const go = (t: Todo) => {
    if (t.tab) openTab(t.tab);
    setSideOpen(false);
    setFlash((f) => ({ section: t.section, words: t.find, n: (f?.n ?? 0) + 1 }));
  };

  const onPdf = async () => {
    setPdfBusy(true);
    try {
      const bytes = await system.buildPdf(char, d, rec.books);
      downloadBlob(new Blob([bytes as BlobPart], { type: "application/pdf" }), `${fileSafe(char.name)}_${system.id}_lvl${char.level}.pdf`);
    } catch (e) {
      console.error(e);
      alert("Couldn't make the PDF: " + (e instanceof Error ? e.message : String(e)));
    } finally {
      setPdfBusy(false);
    }
  };

  const tabErrors = (id: string) => (d.warnings as Warning[]).filter((w) => w.tab === id && w.level !== "info").length;
  const Active = system.tabs.find((t) => t.id === tab)?.Component;
  const Progress = tab === PROGRESS_TAB ? system.Progress : undefined;
  const maxLevel = system.maxLevelFor?.(char) ?? system.maxLevel;
  const card = system.tableCard?.(char, d) ?? null;
  const hero = skinOf(theme).layout === "hero";
  const body = (
    <RollScope>
      {Progress ? (
        <LazyScreen fallback={<div className="tree-loading" aria-busy="true" />}>
        <Progress
          c={char}
          d={d}
          set={set}
          books={rec.books}
          celebrate={celebrate}
          onCelebrated={() => setCelebrate(null)}
          onLevelUp={char.level < maxLevel ? () => changeLevel(char.level + 1) : undefined}
          sidebarLevelUp={hero}
          onTab={openTab}
        />
        </LazyScreen>
      ) : Active ? (
        <Active c={char} d={d} set={set} books={rec.books} />
      ) : (
        <SheetTab system={system} c={char} d={d} set={set} withHp={!hero} />
      )}
    </RollScope>
  );
  const target = levelReady && levelReady.level !== char.level ? Math.min(levelReady.level, maxLevel) : null;
  const awardItem =
    target && target > char.level ? (
      <div className="award-todo">
        <strong>Level up ready</strong>
        <span>
          {levelReady!.session} plays at level {target}. See what you gain and make your choices.
        </span>
        <button type="button" className="btn primary small climb" onClick={() => changeLevel(target)}>
          <LevelArrow />
          Level up to {target}
        </button>
      </div>
    ) : target && target < char.level ? (
      <div className="award-todo">
        <strong>Lower to level {target}?</strong>
        <span>
          {levelReady!.session} plays at level {target}; {char.name || "this character"} is level {char.level}. A suggestion: you decide.
        </span>
        <span className="award-btns">
          <button type="button" className="btn small" onClick={() => changeLevel(target)}>
            Lower to {target}
          </button>
          {onKeepLevel && (
            <button type="button" className="btn ghost small" onClick={onKeepLevel}>
              Keep level {char.level}
            </button>
          )}
        </span>
      </div>
    ) : null;
  const levelOptions = Array.from({ length: maxLevel }, (_, i) => i + 1);
  const dismiss = (id: string) => {
    const p = pending.filter((x) => x !== id);
    setPending(p);
    onUpdate({ pending: p });
  };

  const canChangeBooks = hasOptionalBooks(system);
  const versionStrip = versions?.current ? <VersionStrip versions={versions} system={system} d={d} /> : null;

  const tabsNav = (
    <nav className="tabs" role="tablist">
      <button role="tab" aria-selected={!Active && !Progress} className={!Active && !Progress ? "on" : ""} onClick={() => openTab(SHEET_TAB)}>
        Sheet
      </button>
      {system.tabs.filter((t) => t.afterSheet).map((t) => (
        <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "on" : ""} onClick={() => openTab(t.id)}>
          {t.label}
        </button>
      ))}
      {system.Progress && (
        <button role="tab" aria-selected={!!Progress} className={Progress ? "on" : ""} onClick={() => openTab(PROGRESS_TAB)}>
          Progression
        </button>
      )}
      {system.tabs.filter((t) => !t.afterSheet).map((t) => (
        <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "on" : ""} onClick={() => openTab(t.id)}>
          {t.label}
          {tabErrors(t.id) > 0 && <span className="badge">{tabErrors(t.id)}</span>}
        </button>
      ))}
    </nav>
  );
  const hpMax = card?.hpMax ?? 0;
  const mood = moodOf(currentHp(char.play ?? {}, hpMax), hpMax, char.play ?? {}, (char as { inspiration?: boolean }).inspiration === true);
  const portraitLabel = char.portrait ? "Change the portrait" : "Add a portrait";
  const crestButton = (size?: number) => (
    <button type="button" className="crest-btn" aria-label={portraitLabel} title={portraitLabel} onClick={() => setPortraitOpen(true)}>
      <Crest identity={d.identity} level={char.level} maxLevel={system.maxLevel} portrait={char.portrait} size={size} badge={size === undefined} species={hero ? (char as { species?: string }).species : undefined} mood={hero ? mood : undefined} />
      <span className="crest-cam" aria-hidden="true">
        <CameraIcon size={16} />
      </span>
    </button>
  );
  const dialogs = (
    <>
      {portraitOpen && (
        <PortraitDialog
          current={char.portrait}
          name={char.name}
          onSave={(portrait) => {
            set({ portrait: portrait ?? undefined });
            setPortraitOpen(false);
          }}
          onClose={() => setPortraitOpen(false)}
        />
      )}
      {booksOpen && (
        <BooksDialog
          system={system}
          books={rec.books}
          inUse={(b) => (system.derive(char, b).warnings as Warning[]).filter((w) => w.level !== "info").map((w) => w.text)}
          onSave={(b) => {
            onUpdate({ books: b });
            setBooksOpen(false);
          }}
          onClose={() => setBooksOpen(false)}
        />
      )}
      {dialog && (
        <LevelChangeDialog
          key={dialog.kind === "change" ? `c${dialog.target}` : `r${dialog.ids.join()}`}
          system={system}
          char={char}
          books={rec.books}
          pending={pending}
          mode={dialog}
          onCommit={commitFromDialog}
          onClose={closeDialog}
          celebrated={!!system.Progress}
          multiclassOff={multiclassOff}
        />
      )}
    </>
  );

  // ---------- "Hero" skin: the character in a sidebar on the left (UI rules in CLAUDE.md) ----------
  if (hero) {
    const books = rec.books.map((b) => bookName(system, b)).join(", ");
    const color = classColor(d.identity);
    return (
      <div className={`hero-shell ${color ? "class-look" : ""}`} style={color ? ({ "--crest-color": color } as CSSProperties) : undefined}>
        <aside className={`hero-side char-side ${sideOpen ? "open" : ""}`}>
          {color && <Embers color={color} level={char.level} maxLevel={system.maxLevel} light={theme === "light"} />}
          <button type="button" className="hero-back" onClick={onBack} aria-label="My characters">
            ‹ <span className="back-label">My characters</span>
          </button>
          {versions && <VersionPicker versions={versions} />}
          {crestButton()}
          <div className="hero-id">
            <input className="hero-name" value={char.name} onChange={(e) => set({ name: e.target.value })} aria-label="Character name" placeholder="Name your hero" />
            <span className="hero-sub">{d.identity}</span>
            {canChangeBooks ? (
              <button type="button" className="hero-system" title={`Rules fixed at creation. Books: ${books}. Click to change the books.`} onClick={() => setBooksOpen(true)}>
                {system.short} · {rec.books.length} book{rec.books.length > 1 ? "s" : ""}
              </button>
            ) : (
              <span className="hero-system" title={`Rules fixed at creation. Books: ${books}.`}>
                {system.short} · {rec.books.length} book{rec.books.length > 1 ? "s" : ""}
              </span>
            )}
          </div>
          <RollScope>
            <PlayHp c={char} card={card} set={set} compact onDown={() => (setTab(SHEET_TAB), setSideOpen(false))} />
          </RollScope>
          <SideToggle open={sideOpen} onToggle={() => setSideOpen((o) => !o)} dot={todos.length > 0 || !!target} />
          <div className="hero-side-extra">
          <TodoBox
            todos={todos}
            notes={notes}
            top={awardItem}
            onGo={go}
            onDismiss={dismiss}
            onChooseNow={waiting.length ? () => setDialog({ kind: "resume", ids: waiting.map((u) => u.id) }) : undefined}
          />
          <div className="hero-foot">
            {char.level < maxLevel && (
              <button type="button" className="btn primary hero-levelup climb" onClick={() => changeLevel(char.level + 1)}>
                <LevelArrow />
                Level up to {char.level + 1}
              </button>
            )}
            <div className="hero-foot-row">
              <label className="level-pick">
                <span>Level</span>
                <select value={char.level} onChange={(e) => Number(e.target.value) !== char.level && changeLevel(Number(e.target.value))}>
                  {levelOptions.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <MoreMenu>
                <button type="button" onClick={onPdf} disabled={pdfBusy}>
                  {pdfBusy ? "Making PDF…" : "Download PDF"}
                </button>
                <button type="button" onClick={() => setPortraitOpen(true)}>
                  {portraitLabel}
                </button>
                <button type="button" onClick={() => exportJson({ ...rec, data: char, pending })}>
                  Export as file
                </button>
                {canChangeBooks && (
                  <button type="button" onClick={() => setBooksOpen(true)}>
                    Change books
                  </button>
                )}
                <div className="more-row">
                  <SkinPicker theme={theme} onChange={onTheme} />
                </div>
              </MoreMenu>
            </div>
            <span className="hero-saved" aria-live="polite">
              {SAVE_TEXT[save]}
            </span>
          </div>
          </div>
        </aside>
        <main className="hero-main char-main">
          {versionStrip}
          {tabsNav}
          <div className="tab-body" ref={bodyRef}>
            {body}
          </div>
          <p className="credits muted">{system.credits}</p>
        </main>
        {dialogs}
        <JustChanged system={system} d={d} />
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <Brand onClick={onBack} />
        {crestButton(56)}
        <div className="identity">
          <input className="name-input" value={char.name} onChange={(e) => set({ name: e.target.value })} aria-label="Character name" />
          <span className="identity-sub">{d.identity}</span>
        </div>
        {canChangeBooks ? (
          <button
            type="button"
            className="system-badge as-button"
            title={`Rules fixed at creation. Books: ${rec.books.map((b) => bookName(system, b)).join(", ")}. Click to change the books.`}
            onClick={() => setBooksOpen(true)}
          >
            {system.short} · {rec.books.length} book{rec.books.length > 1 ? "s" : ""} ✎
          </button>
        ) : (
          <span className="system-badge" title={`Rules fixed at creation. Books: ${rec.books.map((b) => bookName(system, b)).join(", ")}`}>
            {system.short} · {rec.books.length} book{rec.books.length > 1 ? "s" : ""}
          </span>
        )}
        <label className="level-pick">
          <span>Level</span>
          <select value={char.level} onChange={(e) => Number(e.target.value) !== char.level && changeLevel(Number(e.target.value))}>
            {levelOptions.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onBack}>
            ← My characters
          </button>
          <SkinPicker theme={theme} onChange={onTheme} />
          <button type="button" className="btn ghost" onClick={() => exportJson({ ...rec, data: char, pending })}>
            Export JSON
          </button>
          <button type="button" className="btn primary" onClick={onPdf} disabled={pdfBusy}>
            {pdfBusy ? "Making PDF…" : "Download PDF"}
          </button>
        </div>
      </header>
      <p className="save-status" aria-live="polite">
        {SAVE_TEXT[save]}
      </p>
      {versions && (
        <div className="version-bar">
          <VersionPicker versions={versions} />
        </div>
      )}

      <div className="layout single">
        <main className="main">
          <TodoBox
            variant="banner"
            todos={todos}
            notes={notes}
            top={awardItem}
            onGo={go}
            onDismiss={dismiss}
            onChooseNow={waiting.length ? () => setDialog({ kind: "resume", ids: waiting.map((u) => u.id) }) : undefined}
          />
          {versionStrip}
          {tabsNav}
          <div className="tab-body" ref={bodyRef}>
            {body}
          </div>
          <p className="credits muted">{system.credits}</p>
        </main>
      </div>
      {dialogs}
      <JustChanged system={system} d={d} />
    </div>
  );
}
