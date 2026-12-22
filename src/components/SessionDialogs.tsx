// Sessions on the library page: the Sessions section, the Host and Join dialogs (REQUIREMENTS §4.1, §4.2), and
// small pieces the session page shares. Kept apart from Sessions.tsx so the session page loads only when opened.
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { getSystem, isAvailable, SYSTEM_LIST, SYSTEMS } from "../systems/registry";
import { bookName, type AnySystem, type SystemId } from "../systems/types";
import type { StoredCharacter } from "../storage";
import { codeComplete, createSession, featGap, featsWord, inviteLink, joinBlocker, joinSession, normalizeCode, previewSession, sessionCode, sessionError, summarize, swapCharacter, setSeatVersion, type Preview, type SessionInfo } from "../sessions";
import { BookChecklist, normalizeBooks } from "./BookChecklist";
import { Crest } from "./Hero";

export const charName = (rec: StoredCharacter) => ((rec.data as { name?: string }).name || "Unnamed").trim();

// ---------------------------------------------------------------------------------------------
// Library sidebar: Host, Join, and the active sessions.

export function SessionsNav({ count, onAll, onHost, onJoin }: { count: number; onAll: () => void; onHost: () => void; onJoin: () => void }) {
  return (
    <nav className="sessions-nav" aria-label="Sessions">
      <span className="hero-label">Sessions</span>
      <div className="sessions-actions">
        <button type="button" className="btn small" onClick={onHost}>
          Host a session
        </button>
        <button type="button" className="btn small" onClick={onJoin}>
          Join a session
        </button>
      </div>
      {count > 0 && (
        <button type="button" className="session-link" onClick={onAll}>
          <span className="session-link-name">All sessions ({count}) ›</span>
          <span className="session-link-sub">Hosting and playing, last activity</span>
        </button>
      )}
    </nav>
  );
}

// ---------------------------------------------------------------------------------------------
// Small dialog shell.

export function Dialog({ title, intro, children, foot, onClose, label }: { title: string; intro?: ReactNode; children?: ReactNode; foot: ReactNode; onClose: () => void; label?: string }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={label ?? title} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="modal session-modal">
        <header className="modal-hero compact">
          <h2>{title}</h2>
          {intro && <p>{intro}</p>}
        </header>
        {children != null && children !== false && <div className="modal-body">{children}</div>}
        <footer className="modal-foot">{foot}</footer>
      </div>
    </div>
  );
}

export const Err = ({ text }: { text: string }) =>
  text ? (
    <p className="auth-error" role="alert">
      {text}
    </p>
  ) : null;

/** Copy / share buttons for the invite code and link. */
export function InviteBox({ code, name }: { code: string; name: string }) {
  const [copied, setCopied] = useState("");
  const link = inviteLink(code);
  const copy = async (what: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(what === "code" ? code : link);
      setCopied(what);
      setTimeout(() => setCopied(""), 1800);
    } catch {
      prompt("Copy this:", what === "code" ? code : link);
    }
  };
  const share = () => navigator.share?.({ title: name, text: `Join "${name}" on Character Forge with the code ${code}`, url: link }).catch(() => {});
  return (
    <div className="invite-box">
      <span className="hero-label">Invite code</span>
      <strong className="invite-code">{code}</strong>
      <div className="invite-actions">
        <button type="button" className="btn small" onClick={() => copy("code")}>
          {copied === "code" ? "Copied" : "Copy code"}
        </button>
        <button type="button" className="btn small" onClick={() => copy("link")}>
          {copied === "link" ? "Copied" : "Copy link"}
        </button>
        {typeof navigator.share === "function" && (
          <button type="button" className="btn small" onClick={share}>
            Share
          </button>
        )}
      </div>
    </div>
  );
}

/** Rule-set picker: only the available ones can be picked; the rest say "Coming soon". */
function RulesPicker({ value, onChange }: { value: SystemId; onChange: (s: AnySystem) => void }) {
  return (
    <div className="rules-picker" role="radiogroup" aria-label="Rules">
      {SYSTEM_LIST.map((s) => {
        const ok = isAvailable(s.id);
        return (
          <button key={s.id} type="button" role="radio" aria-checked={value === s.id} disabled={!ok} className={`rules-option ${value === s.id ? "on" : ""}`} onClick={() => onChange(getSystem(s.id)!)}>
            <strong>{s.name}</strong>
            {!ok && <span className="soon">Coming soon</span>}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Host a session (§4.1).

export function HostDialog({ onClose, onCreated, onOpen }: { onClose: () => void; onCreated: () => void; onOpen: (id: string) => void }) {
  const first = SYSTEMS.find((s) => isAvailable(s.id))!;
  const [name, setName] = useState("");
  const [system, setSystem] = useState<AnySystem>(first);
  const [books, setBooks] = useState<string[]>(first.books.map((b) => b.id));
  const [level, setLevel] = useState(1);
  const [bonusFeats, setBonusFeats] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [made, setMade] = useState<{ id: string; code: string } | null>(null);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const s = await createSession(name.trim(), system.id, normalizeBooks(system, books), Math.min(level, system.maxLevel), system.bonusFeats ? bonusFeats : 0);
      const code = await sessionCode(s.id);
      setMade({ id: s.id, code });
      onCreated();
    } catch (err) {
      setError(sessionError(err));
    } finally {
      setBusy(false);
    }
  };

  if (made)
    return (
      <Dialog
        title="Your session is ready"
        intro="Send the code or the link to your players. They join with one of their characters."
        onClose={onClose}
        foot={
          <>
            <button type="button" className="btn ghost" onClick={onClose}>
              Close
            </button>
            <button type="button" className="btn primary" onClick={() => onOpen(made.id)}>
              Open the session
            </button>
          </>
        }
      >
        <InviteBox code={made.code} name={name.trim()} />
      </Dialog>
    );

  return (
    <Dialog
      title="Host a session"
      intro="A session is your game. It stays open for as many game nights as you play."
      onClose={onClose}
      foot={
        <>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="host-form" className="btn primary" disabled={busy || !name.trim()}>
            {busy ? "Creating…" : "Create session"}
          </button>
        </>
      }
    >
      <form id="host-form" className="auth-form" onSubmit={create}>
        <label className="auth-field">
          <span>Name</span>
          <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Curse of the Ashen King" autoFocus />
        </label>
        <div className="auth-field">
          <span>Rules</span>
          <RulesPicker
            value={system.id}
            onChange={(s) => {
              setSystem(s);
              setBooks(s.books.map((b) => b.id));
            }}
          />
        </div>
        <label className="auth-field">
          <span>Characters' level</span>
          <LevelSelect max={system.maxLevel} value={Math.min(level, system.maxLevel)} onChange={setLevel} />
          <small className="auth-hint">The level the party plays at. A player joining with another level gets a suggestion to change it.</small>
        </label>
        {system.bonusFeats && (
          <div className="auth-field">
            <span>Bonus feats</span>
            <FeatStepper value={bonusFeats} onChange={setBonusFeats} />
            <small className="auth-hint">Extra feats every character gets, on top of their class's. Players joining with another number get a suggestion to change it.</small>
          </div>
        )}
        <div className="auth-field">
          <span>Allowed books</span>
          <BookChecklist system={system} books={books} onChange={setBooks} />
          <small className="auth-hint">Players can join with characters that use only these books.</small>
        </div>
        <Err text={error} />
      </form>
    </Dialog>
  );
}

export function LevelSelect({ max, value, onChange, label }: { max: number; value: number; onChange: (n: number) => void; label?: string }) {
  return (
    <select value={value} aria-label={label} onChange={(e) => onChange(Number(e.target.value))}>
      {Array.from({ length: Math.max(1, max) }, (_, i) => i + 1).map((n) => (
        <option key={n} value={n}>
          Level {n}
        </option>
      ))}
    </select>
  );
}

// ---------------------------------------------------------------------------------------------
// Join a session (§4.2), also used to swap the character in a session.

export function JoinDialog({
  lib,
  initialCode = "",
  swap,
  onClose,
  onJoined,
  onCreateFor,
  inSessions,
  onCopy,
}: {
  lib: StoredCharacter[];
  initialCode?: string;
  /** Swap mode: the session is known; pick another character. */
  swap?: { session: SessionInfo; current: string };
  onClose: () => void;
  onJoined: (sessionId: string) => void;
  onCreateFor?: (p: Preview, code: string) => void;
  /** The sessions a character already plays in (their names). */
  inSessions?: (characterId: string) => string[];
  /** Make a separate copy of a character in the library (saved), for "Join with a copy". */
  onCopy?: (rec: StoredCharacter, name: string) => Promise<StoredCharacter>;
}) {
  const [code, setCode] = useState(normalizeCode(initialCode));
  const [preview, setPreview] = useState<Preview | null>(
    swap ? { ...swap.session, host_name: "", is_host: false, my_character: swap.current } : null,
  );
  const [pick, setPick] = useState("");
  // Asked only when the character already plays in another session (user, 2026-11-24):
  // "version": its own sheet for this session, inside the character; "copy": a separate character.
  // A character's first session just uses the character.
  const [how, setHow] = useState<"version" | "copy">("version");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const elsewhereOf = (id: string) => (inSessions?.(id) ?? []).filter((n) => n !== preview?.name);
  const choose = (id: string) => {
    setPick(id);
    setHow("version");
  };

  const lookUp = async (c = code) => {
    setBusy(true);
    setError("");
    try {
      const p = await previewSession(c);
      if (!p) setError("No session has that code. Check it and try again.");
      else setPreview(p);
    } catch (err) {
      setError(sessionError(err));
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (!swap && codeComplete(normalizeCode(initialCode))) lookUp(normalizeCode(initialCode));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const join = async () => {
    const picked = lib.find((r) => r.id === pick);
    if (!picked || !preview) return;
    setBusy(true);
    setError("");
    try {
      const name = (picked.data as { name?: string }).name || "Unnamed";
      const asked = elsewhereOf(picked.id).length > 0;
      const mode = asked ? how : null;
      const rec = mode === "copy" && onCopy ? await onCopy(picked, `${name} (${preview.name})`) : picked;
      if (swap) await swapCharacter(preview.id, rec);
      else await joinSession(code, rec);
      // A swap may replace a version seat; a new join starts as "follows the character".
      if (mode === "version" || swap) await setSeatVersion(preview.id, mode === "version");
      onJoined(preview.id);
    } catch (err) {
      setError(sessionError(err));
    } finally {
      setBusy(false);
    }
  };

  if (!preview)
    return (
      <Dialog
        title="Join a session"
        intro="Enter the invite code your host sent you."
        onClose={onClose}
        foot={
          <>
            <button type="button" className="btn ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" form="join-form" className="btn primary" disabled={busy || !codeComplete(code)}>
              {busy ? "Looking…" : "Find session"}
            </button>
          </>
        }
      >
        <form
          id="join-form"
          className="auth-form"
          onSubmit={(e) => {
            e.preventDefault();
            lookUp();
          }}
        >
          <label className="auth-field">
            <span>Invite code</span>
            <input className="code-input" value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} placeholder="K7P-2QX" autoFocus autoCapitalize="characters" autoComplete="off" spellCheck={false} />
          </label>
          <Err text={error} />
        </form>
      </Dialog>
    );

  const system = getSystem(preview.system);
  const blockedTop = preview.is_host
    ? "You host this session."
    : !swap && preview.my_character
      ? "You're already in this session."
      : preview.status !== "active"
        ? "This session has ended."
        : !swap && preview.joining_locked
          ? "The host has locked joining for now. Ask them to unlock it."
          : "";
  const rows = [...lib].sort((a, b) => b.updated - a.updated).map((rec) => ({ rec, block: joinBlocker(rec, preview) }));
  const eligible = rows.filter((r) => !r.block);

  return (
    <Dialog
      title={swap ? "Swap character" : preview.name}
      intro={
        swap ? (
          "Pick the character to play in this session. Its current state is copied in."
        ) : (
          <>
            Hosted by <strong>{preview.host_name || "someone"}</strong> · {system?.name} · {preview.books.map((b) => (system ? bookName(system, b) : b)).join(", ")}
          </>
        )
      }
      onClose={onClose}
      foot={
        <>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          {!blockedTop && (
            <button type="button" className="btn primary" disabled={busy || !pick || pick === swap?.current} onClick={join}>
              {busy ? "Joining…" : swap ? "Swap character" : "Join"}
            </button>
          )}
        </>
      }
    >
      {blockedTop ? (
        <p className="auth-tip">{blockedTop}</p>
      ) : (
        <>
          <p className="join-ask">
            Which character will you play? <span className="counter">{eligible.length} can join</span>
          </p>
          <ul className="join-list" role="radiogroup" aria-label="Your characters">
            {rows.map(({ rec, block }) => {
              const s = summarize(rec.system, rec.books, rec.data);
              const sys = getSystem(rec.system);
              return (
                <li key={rec.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={pick === rec.id}
                    disabled={!!block || rec.id === swap?.current}
                    className={`join-row ${pick === rec.id ? "on" : ""}`}
                    onClick={() => choose(rec.id)}
                  >
                    <Crest identity={s.identity ?? ""} level={s.level ?? 1} maxLevel={sys?.maxLevel ?? 20} size={52} badge={false} portrait={s.portrait} />
                    <span className="join-row-text">
                      <strong>{s.name}</strong>
                      <span className="muted">
                        Level {s.level} · {s.identity}
                      </span>
                      {rec.id === swap?.current && <span className="muted">Playing now</span>}
                      {block && <span className="join-reason">{block.reason}</span>}
                      {block?.tip && <span className="join-tip">{block.tip}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {lib.length === 0 && <p className="muted">You don't have any characters yet.</p>}
          {pick && onCopy && (() => {
            const rec = lib.find((r) => r.id === pick);
            if (!rec) return null;
            const s = summarize(rec.system, rec.books, rec.data);
            const lvl = s.level ?? 1;
            const elsewhere = elsewhereOf(rec.id);
            const target = preview.level;
            const copyName = `${s.name} (${preview.name})`;
            const levelNote = target && target !== lvl;
            const gap = featGap(rec.system, rec.data, preview.bonus_feats);
            const featNote = gap && (gap.over || gap.slots < gap.allowed || gap.short);
            if (!elsewhere.length && !levelNote && !featNote) return null;
            return (
              <div className="join-how">
                {elsewhere.length > 0 && (
                  <>
                    <span className="join-ask">
                      {s.name} already plays in {elsewhere.join(", ")}. How do you want to play {s.name} here?
                    </span>
                    <div className="join-how-opts" role="radiogroup" aria-label="A copy or a version">
                      <button type="button" role="radio" aria-checked={how === "copy"} className={`join-how-opt ${how === "copy" ? "on" : ""}`} onClick={() => setHow("copy")}>
                        <strong>Join and make a copy</strong>
                        <span className="muted">A separate character, “{copyName}”, in your list. It levels and changes on its own; the original stays as it is.</span>
                      </button>
                      <button type="button" role="radio" aria-checked={how === "version"} className={`join-how-opt ${how === "version" ? "on" : ""}`} onClick={() => setHow("version")}>
                        <strong>Make a version</strong>
                        <span className="muted">Still one character, with its own sheet for this session: level, HP, spells and items changed here stay here. Switch versions at the top of {s.name}'s page.</span>
                      </button>
                    </div>
                  </>
                )}
                {levelNote && (
                  <p className="join-level" role="note">
                    {target > lvl
                      ? `This session plays at level ${target}; ${s.name} is level ${lvl}. After joining you'll get a “Level up to ${target}” to-do, with the choices to make.`
                      : `This session plays at level ${target}; ${s.name} is level ${lvl}. After joining you'll get a suggestion to lower it to ${target}.`}
                  </p>
                )}
                {featNote && gap && (
                  <p className="join-level" role="note">
                    {gap.over
                      ? `This session gives ${featsWord(gap.allowed)}; ${s.name} has ${gap.slots}. You can still join: remove the extra on the Abilities tab, or keep it if your DM agrees.`
                      : `This session gives every character ${featsWord(gap.allowed)}; ${s.name} has ${gap.chosen} chosen. After joining you'll get a to-do to choose ${gap.allowed - gap.chosen === 1 ? "it" : "them"}.`}
                  </p>
                )}
              </div>
            );
          })()}
          {!swap && onCreateFor && (
            <button type="button" className="link" onClick={() => onCreateFor(preview, code)}>
              Create a new character for this session
            </button>
          )}
          <Err text={error} />
        </>
      )}
    </Dialog>
  );
}

// ---------------------------------------------------------------------------------------------
// Small dialogs for the host's menu.

/** Bonus feats allowed in a session: a − n + stepper (host dialog, party cards). */
export function FeatStepper({ value, onChange, label = "Bonus feats" }: { value: number; onChange: (n: number) => void; label?: string }) {
  return (
    <span className="stepper feat-stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(0, value - 1))} disabled={value <= 0} aria-label={`${label}: one less`}>
        −
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(Math.min(10, value + 1))} disabled={value >= 10} aria-label={`${label}: one more`}>
        +
      </button>
    </span>
  );
}
