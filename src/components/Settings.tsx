// Settings (user, 2026-12-22; boards 17–19 of the canvas): Look (this device, look.ts), Dice and play (the account,
// playSettings.ts), Account. Opened from the gear at the foot of the sidebar.
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { authError, MIN_PASSWORD, saveDisplayName, saveSettings, supabase, type Profile } from "../cloud";
import { useEggs, type Eggs } from "../eggs/find";
import { BACKGROUNDS, deviceStill, loadBackground, loadMotion, setBackground, setMotion, skinFor, type Background, type Motion, type ThemeChoice } from "../look";
import { changePlaySettings, usePlaySettings, type PlaySettings } from "../playSettings";
import { downloadBackup, type StoredCharacter, type Theme } from "../storage";
import { getSystem } from "../systems/registry";
import { applyUiSize, readUiSize, stepUiSize, UI_SIZES } from "../uiSize";
import { AccountRow, type Account } from "./AccountRow";
import { Brand, changeSkin, SkinPicker } from "./Brand";
import { DrawerHead, DrawerScrim, MainNav, MenuButton, SettingsLink, type Place } from "./MainMenu";
import { useSmoothHeight } from "./smooth";
import { SongRow } from "./SongRow";

const TABS = [
  { id: "look", name: "Look" },
  { id: "play", name: "Dice and play" },
  { id: "account", name: "Account" },
] as const;
type TabId = (typeof TABS)[number]["id"];

interface Props {
  theme: Theme;
  choice: ThemeChoice;
  onTheme: (t: ThemeChoice) => void;
  go: (p: Place) => void;
  account: Account;
  profile: Profile | null;
  userId: string;
  lib: StoredCharacter[];
  onProfile: (p: Profile) => void;
}

export function Settings(props: Props) {
  const { theme, onTheme, go, account } = props;
  const [menu, setMenu] = useState(false);
  const [tab, setTab] = useState<TabId>("look");
  const strip = useRef<HTMLDivElement>(null);
  const eggs = useEggs();
  const arrows = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = (TABS.findIndex((t) => t.id === tab) + step + TABS.length) % TABS.length;
    setTab(TABS[i].id);
    strip.current?.querySelectorAll("button")[i]?.focus();
  };
  return (
    <div className="hero-shell settings-page">
      <aside className={`hero-side drawer-side ${menu ? "open" : ""}`}>
        <MenuButton open={menu} onClick={() => setMenu(true)} />
        <Brand />
        <span className="drawer-title" onClick={eggs.title}>
          Settings
        </span>
        <div className="hero-side-extra">
          <DrawerHead open={menu} onClose={() => setMenu(false)} />
          <MainNav current="settings" go={go} />
          <div className="hero-foot">
            <SkinPicker theme={theme} onChange={onTheme} />
            <SettingsLink on go={() => setMenu(false)} />
            <AccountRow account={account} />
          </div>
        </div>
        <DrawerScrim open={menu} onClose={() => setMenu(false)} />
      </aside>
      <main className="hero-main settings">
        <h1 className="settings-title">
          <span onClick={eggs.title}>Settings</span>
        </h1>
        <div className="tabs" role="tablist" aria-label="Settings" ref={strip} onKeyDown={arrows}>
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" id={`set-tab-${t.id}`} aria-controls="set-panel" aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
              {t.name}
            </button>
          ))}
        </div>
        <Panel key={tab} tab={tab}>
          {tab === "look" ? <Look {...props} eggs={eggs} /> : tab === "play" ? <Play userId={props.userId} /> : <AccountTab {...props} eggs={eggs} />}
        </Panel>
      </main>
    </div>
  );
}

function Panel({ tab, children }: { tab: TabId; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useSmoothHeight(ref);
  return (
    <section ref={ref} className="card set-panel" role="tabpanel" id="set-panel" aria-labelledby={`set-tab-${tab}`}>
      {children}
    </section>
  );
}

/** One setting: its name, a line on what it does, the control. `stack` = the control goes below on a phone. */
function Row({ title, note, stack, children }: { title: string; note?: ReactNode; stack?: boolean; children: ReactNode }) {
  return (
    <div className={`set-row ${stack ? "stack" : ""}`}>
      <div className="set-text">
        <strong>{title}</strong>
        {note && <p>{note}</p>}
      </div>
      {children}
    </div>
  );
}

function Choice<T extends string>({ label, options, value, onPick }: { label: string; options: [T, string][]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="set-seg" role="group" aria-label={label}>
      {options.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onPick(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}

// ---- Look ------------------------------------------------------------------------------------------------------

const MOTION_SAYS: Record<Motion, string> = {
  full: "Everything moves, embers too.",
  calm: "Things answer when you touch them. Nothing moves by itself.",
  off: "Nothing moves.",
};

function Look({ theme, choice, onTheme, eggs }: Props & { eggs: Eggs }) {
  const [bg, setBg] = useState<Background>(loadBackground);
  const [motion, setMotionShown] = useState<Motion>(loadMotion);
  const pickTheme = (t: ThemeChoice) => (skinFor(t) === theme ? onTheme(t) : changeSkin(skinFor(t), () => onTheme(t)));
  return (
    <>
      <Row title="Theme" note={theme === "light" ? "Dark also has a choice of backgrounds." : undefined} stack>
        <Choice<ThemeChoice> label="Theme" options={[["dark", "Dark"], ["light", "Light"], ["auto", "Match device"]]} value={choice} onPick={pickTheme} />
      </Row>
      {theme === "dark" && (
        <div className="set-row column">
          <div className="set-text">
            <strong>Background</strong>
          </div>
          <div className="set-bgs" role="group" aria-label="Background">
            {BACKGROUNDS.map((b) => (
              <button key={b.id} type="button" className="set-bg" aria-pressed={bg === b.id} onClick={() => (setBackground(b.id), setBg(b.id))}>
                <span className={`set-pic ${b.id}`} aria-hidden="true">
                  <i />
                </span>
                <span className="set-bg-name">{b.name}</span>
                <svg className="set-check" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6.5 12.5l3.5 3.5 7.5-8" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}
      <Row title="App size">
        <AppSize eggs={eggs} />
      </Row>
      <Row title="Motion" note={deviceStill() ? "Your device is set to reduce motion, so nothing moves." : MOTION_SAYS[motion]} stack>
        <Choice<Motion> label="Motion" options={[["full", "Full"], ["calm", "Calm"], ["off", "Off"]]} value={motion} onPick={(m) => (m !== motion && eggs.motion(), setMotion(m), setMotionShown(m))} />
      </Row>
    </>
  );
}

/** − 100% + : how big the whole app is drawn (src/uiSize.ts). Tapping the number goes back to 100%. */
function AppSize({ eggs }: { eggs: Eggs }) {
  const [size, setSize] = useState(readUiSize);
  // + past the biggest size (src/eggs/find.ts): only the number goes on, and it comes back by itself
  const [past, setPast] = useState<{ times: number; text: string } | null>(null);
  useEffect(() => {
    if (!past) return;
    const t = window.setTimeout(() => setPast(null), 2500);
    return () => window.clearTimeout(t);
  }, [past]);
  const go = (next: number) => {
    setPast(null);
    applyUiSize(next);
    setSize(next);
  };
  const biggest = size === UI_SIZES[UI_SIZES.length - 1];
  const bigger = () => {
    if (!biggest) return go(stepUiSize(size, 1));
    const times = (past?.times ?? 0) + 1, text = eggs.bigger(times);
    setPast(text ? { times, text } : null);
  };
  return (
    <div className="set-size" role="group" aria-label="App size">
      <button type="button" aria-label="Smaller" disabled={size === UI_SIZES[0]} onClick={() => go(stepUiSize(size, -1))}>
        −
      </button>
      <button type="button" className="now" title="Back to 100%" aria-label={`${Math.round(size * 100)}%, back to 100%`} onClick={() => go(1)}>
        {past?.text ?? `${Math.round(size * 100)}%`}
      </button>
      <button type="button" aria-label="Bigger" aria-disabled={biggest} onClick={bigger}>
        +
      </button>
    </div>
  );
}

// ---- Dice and play ---------------------------------------------------------------------------------------------

function Play({ userId }: { userId: string }) {
  const s = usePlaySettings();
  const change = (patch: Partial<PlaySettings>) => void changePlaySettings(userId, patch, (all) => saveSettings(userId, all));
  const books = getSystem("dnd2014")!.books.filter((b) => !b.core);
  return (
    <>
      <Row title="Dice" note={s.dice === "3d" ? "Dice roll across the screen." : "The result shows at once."} stack>
        <Choice<PlaySettings["dice"]> label="Dice" options={[["3d", "3D dice"], ["numbers", "Numbers only"]]} value={s.dice} onPick={(dice) => change({ dice })} />
      </Row>
      <Row title="Hit points when you level up" note="You can still change it at each level." stack>
        <Choice<PlaySettings["hp"]> label="Hit points when you level up" options={[["average", "Average"], ["roll", "Roll"]]} value={s.hp} onPick={(hp) => change({ hp })} />
      </Row>
      <Row title="Books for new characters" note="Ticked for you when you start a character." stack>
        <div className="set-chips" role="group" aria-label="Books for new characters">
          {books.map((b) => {
            const on = !s.skipBooks.includes(b.id);
            return (
              <button key={b.id} type="button" className="set-chip" title={b.name} aria-pressed={on} onClick={() => change({ skipBooks: on ? [...s.skipBooks, b.id] : s.skipBooks.filter((x) => x !== b.id) })}>
                {b.name.split(" ")[0]}
              </button>
            );
          })}
        </div>
      </Row>
      <Row title="Keep the screen on" note="While a session is open on a phone or tablet.">
        <button type="button" className="set-switch" role="switch" aria-checked={s.awake} aria-label="Keep the screen on" onClick={() => change({ awake: !s.awake })} />
      </Row>
    </>
  );
}

// ---- Account ---------------------------------------------------------------------------------------------------

type Said = { ok: boolean; text: string } | null;
const Says = ({ said }: { said: Said }) => said && <span className={said.ok ? "set-ok" : "set-bad"}>{said.text}</span>;

function AccountTab({ profile, account, lib, onProfile, eggs }: Props & { eggs: Eggs }) {
  return (
    <>
      {profile && <NameRow profile={profile} onProfile={onProfile} eggs={eggs} />}
      <PasswordRow email={account.email} />
      <Row title="Save a copy" note="All your characters in one file.">
        <button type="button" className="btn small" disabled={!lib.length} onClick={() => downloadBackup(lib)}>
          Download
        </button>
      </Row>
      {profile?.is_admin && <SongRow />}
      <Row title="Log out">
        <button type="button" className="btn small" onClick={account.onLogout}>
          Log out
        </button>
      </Row>
    </>
  );
}

function NameRow({ profile, onProfile, eggs }: { profile: Profile; onProfile: (p: Profile) => void; eggs: Eggs }) {
  const [name, setName] = useState(profile.display_name);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<Said>(null);
  const next = name.trim();
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!next || next === profile.display_name) return;
    if (eggs.name(next)) return setName(profile.display_name);
    setBusy(true);
    setSaid(null);
    try {
      await saveDisplayName(profile.id, next);
      onProfile({ ...profile, display_name: next });
      setSaid({ ok: true, text: "Name saved." });
    } catch (err) {
      setSaid({ ok: false, text: authError(err instanceof Error ? err.message : String((err as { message?: string })?.message ?? err)) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Row title="Your name" note={<span role="status">{said ? <Says said={said} /> : "Shown to the other players and the DM."}</span>} stack>
      <form className="set-form" onSubmit={save}>
        <input className="set-field" aria-label="Your name" value={name} maxLength={60} autoComplete="nickname" onChange={(e) => (setName(e.target.value), setSaid(null))} />
        <button type="submit" className="btn small" disabled={busy || !next || next === profile.display_name}>
          Save
        </button>
      </form>
    </Row>
  );
}

function PasswordRow({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<Said>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);
  const close = () => {
    setOpen(false);
    setPassword("");
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) return setSaid({ ok: false, text: `Use at least ${MIN_PASSWORD} characters for the password.` });
    setBusy(true);
    setSaid(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setSaid({ ok: false, text: authError(error.message) });
    close();
    setSaid({ ok: true, text: "Password changed." });
  };
  return (
    <Row title="Password" note={<span role="status">{said ? <Says said={said} /> : open ? `At least ${MIN_PASSWORD} characters.` : email}</span>} stack={open}>
      {open ? (
        <form className="set-form" onSubmit={save} onKeyDown={(e) => e.key === "Escape" && close()}>
          <input type="text" name="username" value={email} autoComplete="username" readOnly hidden />
          <input ref={field} className="set-field" type="password" aria-label="New password" placeholder="New password" value={password} autoComplete="new-password" onChange={(e) => (setPassword(e.target.value), setSaid(null))} />
          <button type="submit" className="btn small" disabled={busy || !password}>
            Save
          </button>
          <button type="button" className="btn small ghost" onClick={() => (close(), setSaid(null))}>
            Cancel
          </button>
        </form>
      ) : (
        <button type="button" className="btn small" onClick={() => (setOpen(true), setSaid(null))}>
          Change password
        </button>
      )}
    </Row>
  );
}
