// The session page for the host and for players (REQUIREMENTS §4). The library's Sessions section and the Host and
// Join dialogs are in SessionDialogs.tsx.
import { useEffect, useRef, useState } from "react";
import { getSystem } from "../systems/registry";
import { bookName } from "../systems/types";
import type { StoredCharacter, Theme } from "../storage";
import { skinOf } from "../skins";
import { deleteSession, featGap, featsWord, loadHostMembers, loadRoster, newSessionCode, removeMember, sessionCode, sessionError, updateSession, type Membership, type RosterRow, type SessionInfo } from "../sessions";
import { BookChecklist, normalizeBooks } from "./BookChecklist";
import { Brand, SkinPicker } from "./Brand";
import { Crest, MoreMenu } from "./Hero";
import { DrawerHead, DrawerScrim, MainNav, MenuButton, SettingsLink, type Place } from "./MainMenu";
import { Lookup } from "./Lookup";
import { EncountersTab } from "./Encounters";
import { MapTab } from "./SessionMap";
import { PlayerBoard } from "./PlayerBoard";
import { cardOf, FeatWarn, LiveView, MemberView, OnlyYou, PartyTab } from "./Party";
import { currentHp, type Live } from "../live";
import { NotesTab } from "./NotesTabs";
import { HostRolls, PlayerTable, useTableRolls } from "./TableDice";
import { setState as setFeedbackState } from "../trail";

import { charName, Dialog, Err, FeatStepper, InviteBox, JoinDialog, LevelSelect } from "./SessionDialogs";
const FOLD_KEY = "character-forge:session-side-folded";
function BooksDialog({ session, onClose, onSaved }: { session: SessionInfo; onClose: () => void; onSaved: () => void }) {
  const system = getSystem(session.system)!;
  const [books, setBooks] = useState(session.books);
  const [error, setError] = useState("");
  const next = normalizeBooks(system, [...new Set([...session.books, ...books])]);
  const save = async () => {
    try {
      await updateSession(session.id, { books: next });
      onSaved();
      onClose();
    } catch (err) {
      setError(sessionError(err));
    }
  };
  return (
    <Dialog
      title="Allowed books"
      intro="Add books players may use. Books already allowed stay on, so nobody's character stops fitting."
      onClose={onClose}
      foot={
        <>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn primary" disabled={next.join() === session.books.join()} onClick={save}>
            Save books
          </button>
        </>
      }
    >
      <BookChecklist system={system} books={books} onChange={(b) => setBooks([...new Set([...session.books, ...b])])} />
      <Err text={error} />
    </Dialog>
  );
}

// ---------------------------------------------------------------------------------------------
// The session page (§4.3 player, §4.4 host).

export function SessionPage({
  session,
  userId,
  membership,
  lib,
  theme,
  onTheme,
  onBack,
  go,
  onChanged,
  onOpenSheet,
  myLive,
  inSessions,
  onCopy,
}: {
  session: SessionInfo;
  userId: string;
  membership?: Membership;
  lib: StoredCharacter[];
  theme: Theme;
  onTheme: (t: Theme) => void;
  onBack: () => void;
  /** The main menu (phone ☰). */
  go?: (p: Place) => void;
  /** Sessions or memberships changed: reload them. */
  onChanged: () => Promise<void> | void;
  onOpenSheet: (characterId: string, memberId: string) => void;
  /** What the DM set for my character here (HP, conditions), freshest first. */
  myLive?: Live;
  inSessions?: (characterId: string) => string[];
  onCopy?: (rec: StoredCharacter, name: string) => Promise<StoredCharacter>;
}) {
  const isHost = session.host_id === userId;
  const system = getSystem(session.system);
  const [roster, setRoster] = useState<RosterRow[] | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<"books" | "swap" | null>(null);
  const [tick, setTick] = useState(0);
  const ended = session.status !== "active";
  const [sideOpen, setSideOpen] = useState(false);
  // PC: the side panel folds to a thin strip (remembered on this device).
  const [folded, setFolded] = useState(() => {
    try {
      return localStorage.getItem(FOLD_KEY) === "1";
    } catch {
      return false;
    }
  });
  const fold = () =>
    setFolded((f) => {
      try {
        localStorage.setItem(FOLD_KEY, f ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !f;
    });
  const [hostTab, setHostTab] = useState<"lookup" | "party" | "encounters" | "map" | "rolls" | "notes">("lookup");
  // Dice at the table: the players' rolls tonight; a gold dot on "Rolls" when new ones came in.
  const [rolls] = useTableRolls(session.id, isHost);
  // Rolls from before the page opened count as seen.
  const [rollsSeen, setRollsSeen] = useState(() => new Date().toISOString());
  const newestRoll = rolls?.[0]?.created_at ?? "";
  useEffect(() => {
    if (hostTab === "rolls" && newestRoll) setRollsSeen(newestRoll);
  }, [hostTab, newestRoll]);
  const unseenRolls = hostTab !== "rolls" && newestRoll > rollsSeen;
  // Someone rolled who isn't in the roster yet (joined after the page opened): reload it.
  const rosterMissing = isHost && !!roster && !!rolls && rolls.some((r) => !roster.some((x) => x.member_id === r.member_id));
  useEffect(() => {
    if (rosterMissing) setTick((n) => n + 1);
  }, [rosterMissing]);
  const [members, setMembers] = useState<Awaited<ReturnType<typeof loadHostMembers>>>([]);
  const [viewMember, setViewMember] = useState<string | null>(null);

  // The host's full view of the members (table cards, in-play state); refreshed every 20 s.
  useEffect(() => {
    if (!isHost) return;
    let live = true;
    const load = () =>
      loadHostMembers(session.id)
        .then((m) => live && setMembers(m))
        .catch(() => {});
    load();
    const t = setInterval(load, 20_000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [isHost, session.id, tick]);

  useEffect(() => {
    setFeedbackState("session", { name: session.name, role: isHost ? "host" : "player", status: session.status, members: roster?.length ?? null, hostTab: isHost ? hostTab : undefined });
    return () => setFeedbackState("session", undefined);
  }, [session.name, session.status, isHost, roster, hostTab]);

  useEffect(() => {
    let live = true;
    loadRoster(session.id)
      .then((r) => live && setRoster(r))
      .catch((e) => live && setError(sessionError(e)));
    if (isHost)
      sessionCode(session.id)
        .then((c) => live && setCode(c))
        .catch(() => {});
    return () => {
      live = false;
    };
  }, [session.id, isHost, tick, membership?.updated_at]);

  const act = async (fn: () => Promise<unknown>, after?: () => void) => {
    setError("");
    try {
      await fn();
      await onChanged();
      setTick((n) => n + 1);
      after?.();
    } catch (e) {
      setError(sessionError(e));
    }
  };

  const myChar = membership && lib.find((r) => r.id === membership.character_id);
  const books = session.books.map((b) => (system ? bookName(system, b) : b)).join(", ");

  const menu = (
    <MoreMenu label="Session actions">
      {isHost ? (
        <>
          {!ended && (
            <button type="button" onClick={() => confirm("Make a new invite code? The old code and link stop working.") && act(async () => setCode(await newSessionCode(session.id)))}>
              New invite code
            </button>
          )}
          {!ended && (
            <button type="button" onClick={() => act(() => updateSession(session.id, { joining_locked: !session.joining_locked }))}>
              {session.joining_locked ? "Unlock joining" : "Lock joining"}
            </button>
          )}
          <button type="button" onClick={() => setDialog("books")}>
            Allowed books
          </button>
          {ended ? (
            <button type="button" onClick={() => act(() => updateSession(session.id, { status: "active" }))}>
              Reopen session
            </button>
          ) : (
            <button
              type="button"
              onClick={() => confirm("End this session? It moves to Past sessions. Players keep their characters; nothing is deleted.") && act(() => updateSession(session.id, { status: "ended" }))}
            >
              End session
            </button>
          )}
          <button type="button" className="danger" onClick={() => confirm(`Delete "${session.name}" for everyone? This can't be undone.`) && act(() => deleteSession(session.id), onBack)}>
            Delete session…
          </button>
        </>
      ) : (
        <>
          {!ended && (
            <button type="button" onClick={() => setDialog("swap")}>
              Swap character
            </button>
          )}
          <button
            type="button"
            className="danger"
            onClick={() => membership && confirm(`Leave "${session.name}"? Your character's session version is removed; your own character stays.`) && act(() => removeMember(membership.id), onBack)}
          >
            Leave session…
          </button>
        </>
      )}
    </MoreMenu>
  );

  const status = (
    <div className="session-status">
      {ended && <span className="pill">Ended</span>}
      {isHost && session.joining_locked && !ended && <span className="pill">Joining locked</span>}
    </div>
  );

  const rosterView = (
    <section aria-label="Who's playing">
      <h2 className="section-title">
        Who's playing <span className="counter">{roster ? roster.length : "…"}</span>
      </h2>
      {roster && roster.length === 0 && (
        <p className="muted">{isHost ? "Nobody has joined yet. Send your players the invite code." : "Nobody else has joined yet."}</p>
      )}
      <div className="roster">
        {roster?.map((r) => {
          const mine = r.user_id === userId;
          return (
            <article key={r.member_id} className={`roster-card ${mine ? "mine" : ""}`}>
              <Crest identity={r.summary.identity ?? ""} level={r.summary.level ?? 1} maxLevel={system?.maxLevel ?? 20} size={64} badge={false} portrait={r.summary.portrait} />
              <div className="roster-text">
                <strong>{r.summary.name ?? "Unnamed"}</strong>
                <span className="muted">
                  Level {r.summary.level ?? "?"} · {r.summary.identity ?? ""}
                </span>
                <span className="roster-player">{mine ? "You" : r.display_name || "A player"}</span>
                {mine && membership && (() => {
                  const gap = featGap(session.system, membership.data, session.bonus_feats);
                  return gap?.over ? <FeatWarn slots={gap.slots} allowed={gap.allowed} /> : null;
                })()}
              </div>
              {mine && membership && (
                <button type="button" className="btn small" onClick={() => onOpenSheet(membership.character_id, membership.id)}>
                  Open sheet
                </button>
              )}
              {isHost && (
                <MoreMenu label={`Actions for ${r.summary.name ?? "this player"}`}>
                  <button type="button" className="danger" onClick={() => confirm(`Remove ${r.display_name || "this player"} from the session?`) && act(() => removeMember(r.member_id))}>
                    Remove from session…
                  </button>
                </MoreMenu>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );

  const myMax = !isHost && membership ? (cardOf(membership, session.system).card?.hpMax ?? 0) : 0;
  const myHp = myMax ? currentHp(myLive ?? membership?.live ?? {}, myMax) : undefined;

  // The player sees what the DM keeps for their character in this session (read-only, D3).
  const myState =
    !isHost && membership ? (
      (() => {
        const live = myLive ?? membership.live ?? {};
        const max = cardOf(membership, session.system).card?.hpMax ?? 0;
        const set = live.hp != null || !!live.temp || !!live.conditions?.length || !!live.exhaustion;
        return set ? (
          <LiveView live={live} max={max} sessionName={session.name} />
        ) : (
          <p className="muted live-none">In this session your DM keeps your HP and conditions. Nothing changed yet: full HP, no conditions.</p>
        );
      })()
    ) : null;
  const mainAction = isHost ? null : membership ? (
    <button type="button" className="btn primary hero-levelup" onClick={() => onOpenSheet(membership.character_id, membership.id)}>
      Open {myChar ? charName(myChar) : "my character"}
    </button>
  ) : null;

  const dialogs = (
    <>
      {dialog === "books" && <BooksDialog session={session} onClose={() => setDialog(null)} onSaved={() => act(async () => {})} />}
      {dialog === "swap" && membership && (
        <JoinDialog
          lib={lib}
          swap={{ session, current: membership.character_id }}
          inSessions={inSessions}
          onCopy={onCopy}
          onClose={() => setDialog(null)}
          onJoined={() => {
            setDialog(null);
            act(async () => {});
          }}
        />
      )}
    </>
  );

  const shown = viewMember ? members.find((m) => m.id === viewMember) : undefined;
  const hostBody = (
    <>
      <nav className="tabs" role="tablist">
        {(["lookup", "party", "encounters", "map", "rolls", "notes"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={hostTab === t}
            className={hostTab === t ? "on" : ""}
            onClick={() => {
              setHostTab(t);
              setViewMember(null);
            }}
          >
            {t === "lookup" ? "Lookup" : t === "party" ? "Party" : t === "encounters" ? "Encounters" : t === "map" ? "Map" : t === "rolls" ? "Rolls" : "Notes"}
            {t === "party" && members.length > 0 && <span className="tab-count">{members.length}</span>}
            {t === "rolls" && unseenRolls && <span className="tab-dot" aria-label="New rolls" />}
          </button>
        ))}
      </nav>
      <div className="tab-body">
        {hostTab === "lookup" && (
          <>
            <OnlyYou>Only you see what you look up.</OnlyYou>
            <Lookup userId={userId} sessionId={session.id} />
          </>
        )}
        {hostTab === "party" &&
          (shown ? (
            <MemberView
              member={shown}
              system={session.system}
              player={roster?.find((r) => r.member_id === shown.id)?.display_name || "a player"}
              onBack={() => setViewMember(null)}
              onChanged={() => setTick((n) => n + 1)}
            />
          ) : (
            <PartyTab rolls={rolls} sessionId={session.id} system={session.system} bonusFeats={session.bonus_feats} members={members} roster={roster ?? []} onOpen={setViewMember} onChanged={() => setTick((n) => n + 1)} />
          ))}
        {hostTab === "encounters" && (
          <EncountersTab sessionId={session.id} system={session.system} hostMembers={members} onPlayersChanged={() => setTick((n) => n + 1)} />
        )}
        {hostTab === "map" && <MapTab sessionId={session.id} userId={userId} members={members} system={session.system} />}
        {hostTab === "rolls" && <HostRolls rolls={rolls} roster={roster ?? []} members={members} systemId={session.system} />}
        {hostTab === "notes" && <NotesTab sessionId={session.id} />}
      </div>
    </>
  );

  const playerBody = (
    <>
      {membership && !ended && <PlayerBoard sessionId={session.id} userId={userId} membership={membership} />}
      {membership && !ended ? (
        <PlayerTable hp={myHp} sessionId={session.id} membership={membership} systemId={session.system} onOpenSheet={() => onOpenSheet(membership.character_id, membership.id)}>
          {myState}
          {rosterView}
        </PlayerTable>
      ) : (
        <>
          {myState}
          {rosterView}
        </>
      )}
    </>
  );

  const saveName = (name: string) => act(() => updateSession(session.id, { name }));
  const saveLevel = (level: number) => act(() => updateSession(session.id, { level }));
  const levelPick = isHost ? <SessionLevel session={session} max={system?.maxLevel ?? 20} onSave={saveLevel} /> : null;
  const feats = session.bonus_feats ?? 0;
  const featPick =
    system?.bonusFeats && session.bonus_feats !== undefined ? (
      isHost ? (
        <span className="session-feats" title="Extra feats every character gets. Players see a to-do when they have fewer and a warning when they have more.">
          <span className="side-label">Bonus feats</span>
          <FeatStepper value={feats} onChange={(n) => act(() => updateSession(session.id, { bonus_feats: n }))} />
        </span>
      ) : feats > 0 ? (
        <span className="session-level-text">+{featsWord(feats)}</span>
      ) : null
    ) : null;
  // Multiclassing (user, 2026-12-03): the host allows it or not (default allowed); players see a pill when it's off.
  const multiOn = session.allow_multiclass !== false;
  const multiPick =
    system?.isMulticlass && session.allow_multiclass !== undefined ? (
      isHost ? (
        <label className="session-multi check" title="When it's off, level up offers only the classes a character has, and a character with two or more classes can't join. Classes already taken stay.">
          <input type="checkbox" checked={multiOn} onChange={(e) => act(() => updateSession(session.id, { allow_multiclass: e.target.checked }))} /> Multiclassing allowed
        </label>
      ) : !multiOn ? (
        <span className="pill session-multi-off">No multiclassing</span>
      ) : null
    ) : null;
  const identity = (
    <div className="session-id">
      <SessionName name={session.name} canEdit={isHost} onSave={saveName} />
      {levelPick ?? (session.level ? <span className="session-level-text">Level {session.level}</span> : null)}
      {featPick}
      {multiPick}
      <span className="hero-sub">{isHost ? "You host this session" : `You play ${myChar ? charName(myChar) : "here"}`}</span>
      <span className="hero-system" title={`Books: ${books}`}>
        {system?.short} · {session.books.length} book{session.books.length === 1 ? "" : "s"}
      </span>
      {status}
    </div>
  );

  if (skinOf(theme).layout === "hero")
    return (
      <div className="hero-shell">
        <aside className={`hero-side session-side drawer-side ${sideOpen ? "open" : ""} ${folded ? "folded" : ""}`}>
          <MenuButton open={sideOpen} onClick={() => setSideOpen(true)} />
          <div className="side-top">
            <button type="button" className="side-fold" onClick={fold} aria-expanded={!folded} aria-label={folded ? "Show the side panel" : "Hide the side panel"} title={folded ? "Show the side panel" : "Hide the side panel"}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M9 4v16" />
              </svg>
            </button>
            <button type="button" className="hero-back" onClick={onBack} aria-label="My characters">
              ‹ <span className="back-label">My characters</span>
            </button>
          </div>
          <span className="side-mono" title={session.name} aria-hidden="true">
            {session.name.trim().charAt(0).toUpperCase() || "S"}
          </span>
          {identity}
          <div className="hero-side-extra">
          <DrawerHead open={sideOpen} onClose={() => setSideOpen(false)} />
          {go && (
            <div className="drawer-only">
              <MainNav current="sessions" go={(p) => (setSideOpen(false), go(p))} />
              <SettingsLink go={go} />
            </div>
          )}
          {levelPick && (
            <div className="drawer-only session-level-drawer">
              <span className="side-label">Characters' level</span>
              {levelPick}
            </div>
          )}
          {isHost && featPick && <div className="drawer-only session-level-drawer">{featPick}</div>}
          {isHost && multiPick && <div className="drawer-only session-level-drawer">{multiPick}</div>}
          {isHost && code && !ended && <InviteBox code={code} name={session.name} />}
          <div className="hero-foot">
            {mainAction}
            <div className="hero-foot-row">
              <SkinPicker theme={theme} onChange={onTheme} />
              {menu}
            </div>
          </div>
          </div>
          <DrawerScrim open={sideOpen} onClose={() => setSideOpen(false)} />
        </aside>
        <main className="hero-main">
          <Err text={error} />
          {isHost ? hostBody : playerBody}
        </main>
        {dialogs}
      </div>
    );

  return (
    <div className="app">
      <header className="topbar">
        <Brand onClick={onBack} />
        <div className="identity">
          <SessionName name={session.name} canEdit={isHost} onSave={saveName} className="page-title" />
          <span className="identity-sub">
            {levelPick ?? (session.level ? `Level ${session.level} · ` : "")}
            {levelPick ? " · " : ""}
            {featPick}
            {featPick ? " · " : ""}
            {multiPick}
            {multiPick ? " · " : ""}
            {isHost ? "You host this session" : `You play ${myChar ? charName(myChar) : "here"}`} · {system?.short} · {books}
          </span>
        </div>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onBack}>
            ← My characters
          </button>
          <SkinPicker theme={theme} onChange={onTheme} />
          {mainAction}
          {menu}
        </div>
      </header>
      {status}
      <Err text={error} />
      <div className="session-classic">
        {isHost && code && !ended && (
          <div className="card">
            <InviteBox code={code} name={session.name} />
          </div>
        )}
        {isHost ? hostBody : playerBody}
      </div>
      {dialogs}
    </div>
  );
}

/** The session's name; the host clicks it to rename (Enter or leaving the box saves, Esc cancels). */
function SessionName({ name, canEdit, onSave, className }: { name: string; canEdit: boolean; onSave: (name: string) => Promise<void>; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  // Shown until the saved name comes back, so the old one doesn't flash.
  const [pending, setPending] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setPending(null), [name]);
  useEffect(() => {
    if (draft !== null) {
      input.current?.focus();
      input.current?.select();
    }
  }, [draft !== null]);
  const shown = pending ?? name;
  const finish = (save: boolean) => {
    const next = (draft ?? "").trim().slice(0, 80);
    setDraft(null);
    if (save && next && next !== name) {
      setPending(next);
      onSave(next).finally(() => setPending(null));
    }
  };
  if (!canEdit) return <h1 className={className}>{shown}</h1>;
  if (draft !== null)
    return (
      <h1 className={`${className ?? ""} session-name editing`}>
        <input
          ref={input}
          className="session-name-input"
          value={draft}
          maxLength={80}
          aria-label="Session name"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => finish(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") finish(true);
            else if (e.key === "Escape") finish(false);
          }}
        />
      </h1>
    );
  return (
    <h1 className={`${className ?? ""} session-name`}>
      <button type="button" className="session-name-btn" onClick={() => setDraft(shown)} title="Rename the session">
        <span>{shown}</span>
        <svg className="session-name-pen" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20h4L19 9l-4-4L4 16v4z" />
          <path d="M14 6l4 4" />
        </svg>
      </button>
    </h1>
  );
}

/** The level the session plays at; the host changes it right here. */
function SessionLevel({ session, max, onSave }: { session: SessionInfo; max: number; onSave: (level: number) => Promise<void> }) {
  const level = Math.min(session.level ?? 1, max);
  return (
    <span
      className="session-level"
      title="The characters' level. Players who join from now on get a suggestion to match it. Players already in keep theirs: use Party → Award a level to everyone."
    >
      <LevelSelect max={max} value={level} onChange={(n) => n !== level && onSave(n)} label="Characters' level" />
    </span>
  );
}
