// Workshop (beta): the account's maps (table `maps`, src/maps.ts). The list follows the skin's layout like the
// other main places; a map opens in the map builder (public/map-builder/, source scripts/mapicons/builder.html),
// shown full screen in a frame. The builder hands each change over with postMessage; MapEditor saves it.
// Building is for computers (the user's choice); on phones maps can only be viewed (MapViewer.tsx; user, 2026-12-10). docs/map-builder.md has the story.
import { useEffect, useRef, useState } from "react";
import { deleteMap, duplicateMap, listMaps, loadMap, missingTable, saveMap, sizeLabel, type MapData, type MapRow } from "../maps";
import { skinOf } from "../skins";
import type { Theme } from "../storage";
import { Brand, SkinPicker } from "./Brand";
import { MoreMenu } from "./Hero";
import { DrawerHead, DrawerScrim, MainNav, MenuButton, SettingsLink, type Place } from "./MainMenu";
import { MapViewer } from "./MapViewer";
import { Voice } from "../voice";

const ago = (t: number) => {
  const days = Math.floor((Date.now() - t) / 86400000);
  return days <= 0 ? "Edited today" : days === 1 ? "Edited yesterday" : days < 7 ? `Edited ${days} days ago` : `Edited ${new Date(t).toLocaleDateString()}`;
};

/** A phone, upright or sideways: the builder is off there (user, 2026-12-10, after the phone tour). */
const PHONE = "(max-width: 640px), (max-height: 500px)";
function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const q = window.matchMedia(PHONE);
    const on = () => setPhone(q.matches);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return phone;
}

const errText = (e: unknown) =>
  missingTable(e) ? "Maps can't be saved yet: the maps table is missing (supabase/migrations/20261202_maps.sql)." : e instanceof Error ? e.message : "Something went wrong.";

export function Workshop({ theme, onTheme, go, userId, onOpen }: { theme: Theme; onTheme: (t: Theme) => void; go: (p: Place) => void; userId: string; onOpen: (id: string | null) => void }) {
  const [maps, setMaps] = useState<MapRow[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const phone = usePhone();
  const [viewing, setViewing] = useState<MapRow | null>(null);

  const reload = () =>
    listMaps()
      .then((m) => (setMaps(m), setError("")))
      .catch((e) => (setMaps([]), setError(errText(e))));
  useEffect(() => {
    reload();
  }, []);

  const act = async (f: () => Promise<void>) => {
    setBusy(true);
    try {
      await f();
      await reload();
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  };
  const remove = (m: MapRow) => confirm(`Delete "${m.name}"? This can't be undone.`) && act(() => deleteMap(m));

  const newBtn = !phone && (
    <button type="button" className="btn primary hero-new" onClick={() => onOpen(null)}>
      + New map
    </button>
  );
  const body = (
    <>
      <header className="hero-page-head">
        <h1>
          Workshop <span className="beta-tag">Beta</span>
        </h1>
        <span className="muted">{maps?.length ? "Your battle maps." : ""}</span>
      </header>
      {phone ? (
        <p className="workshop-phone-note">On a phone you can look at your maps. To make or change one, open the Workshop on a computer or tablet.</p>
      ) : (
        <p className="workshop-phone-tip muted">Tip · Build maps on a computer: the builder needs a wide screen.</p>
      )}
      {error && (
        <div className="welcome-note" role="alert">
          <span>{error}</span>
          <button type="button" className="hero-dismiss" aria-label="Close" onClick={() => setError("")}>
            ×
          </button>
        </div>
      )}
      {maps === null ? (
        <p className="muted">Loading your maps…</p>
      ) : maps.length === 0 ? (
        <div className="empty card">
          <h3>No maps yet</h3>
          <Voice room="maps" />
          {!phone && <p className="muted">Paint the ground, place houses, trees and props, or start from a ready map and change anything.</p>}
          {!phone && (
            <button type="button" className="btn primary" onClick={() => onOpen(null)}>
              + New map
            </button>
          )}
        </div>
      ) : (
        <div className="map-cards" aria-busy={busy}>
          {maps.map((m) => (
            <article className="map-card" key={m.id}>
              <button type="button" className="map-card-open" onClick={() => (phone ? setViewing(m) : onOpen(m.id))}>
                <span className="map-thumb">{m.thumb ? <img src={m.thumb} alt="" /> : <MapIcon />}</span>
                <span className="map-card-text">
                  <strong>{m.name}</strong>
                  <span className="muted">
                    {[sizeLabel(m.ft), m.items ? `${m.items.toLocaleString()} items` : ""].filter(Boolean).join(" · ")}
                  </span>
                  <span className="muted">{ago(m.updated)}</span>
                </span>
              </button>
              {!phone && (
              <MoreMenu label={`More actions for ${m.name}`}>
                <button type="button" onClick={() => act(() => duplicateMap(m, userId))}>
                  Duplicate
                </button>
                <button type="button" className="danger" onClick={() => remove(m)}>
                  Delete…
                </button>
              </MoreMenu>
              )}
            </article>
          ))}
        </div>
      )}
      {viewing && <MapViewer map={viewing} onClose={() => setViewing(null)} />}
    </>
  );

  if (skinOf(theme).layout === "hero")
    return (
      <div className="hero-shell">
        <aside className={`hero-side drawer-side ${menu ? "open" : ""}`}>
          <MenuButton open={menu} onClick={() => setMenu(true)} />
          <Brand />
          {newBtn}
          <div className="hero-side-extra">
            <DrawerHead open={menu} onClose={() => setMenu(false)} />
            <MainNav current="workshop" go={(p) => (setMenu(false), go(p))} />
            <div className="hero-foot">
              <SkinPicker theme={theme} onChange={onTheme} />
              <SettingsLink go={go} />
            </div>
          </div>
          <DrawerScrim open={menu} onClose={() => setMenu(false)} />
        </aside>
        <main className="hero-main workshop-main">{body}</main>
      </div>
    );

  return (
    <div className="app">
      <header className="topbar">
        <Brand onClick={() => go("characters")} />
        <div className="identity">
          <h1 className="page-title">Workshop</h1>
        </div>
        <div className="actions">
          <MainNav current="workshop" go={go} />
          <SkinPicker theme={theme} onChange={onTheme} />
          <SettingsLink go={go} />
          {!phone && (
            <button type="button" className="btn primary" onClick={() => onOpen(null)}>
              + New map
            </button>
          )}
        </div>
      </header>
      <div className="workshop-main">{body}</div>
    </div>
  );
}

const MapIcon = () => (
  <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" />
    <path d="M9 4v14M15 6v14" />
  </svg>
);

type FromBuilder =
  | { cf: "ready" }
  | { cf: "save"; data: MapData; thumb?: string; terrain?: Blob | null }
  | { cf: "dirty" }
  | { cf: "back" }
  | { cf: "flushed" };

/**
 * The map builder, full screen. `id` null = a new map: its row is made on the first save (so backing out of
 * the New map choices leaves nothing behind). Saves run one after another, in order.
 */
export function MapEditor({ id, userId, onClose }: { id: string | null; userId: string; onClose: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const mapId = useRef<string | null>(id);
  const ground = useRef<string | null>(null);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);
  // a change the builder hasn't handed over yet (it waits a moment so typing and dragging make one save)
  const unsaved = useRef(false);
  const leaving = useRef(false);
  const [state, setState] = useState<"loading" | "ready" | string>("loading");
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const post = (m: unknown) => frame.current?.contentWindow?.postMessage(m, location.origin);
    const leave = () => {
      if (leaving.current) return;
      leaving.current = true;
      // Ask the builder to hand over anything not saved yet, then wait for the saves to finish.
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        chain.current.finally(() => closeRef.current());
      };
      const timer = window.setTimeout(finish, 8000);
      const onFlushed = (e: MessageEvent) => {
        if (e.source === frame.current?.contentWindow && (e.data as FromBuilder)?.cf === "flushed") {
          window.removeEventListener("message", onFlushed);
          window.clearTimeout(timer);
          // the save message arrived before "flushed", so it's already in the chain
          window.setTimeout(finish, 0);
        }
      };
      window.addEventListener("message", onFlushed);
      post({ cf: "flush" });
    };
    const onMsg = async (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.origin !== location.origin) return;
      const m = e.data as FromBuilder;
      if (m?.cf === "ready") {
        frame.current?.focus();
        if (!mapId.current) {
          post({ cf: "open" });
          setState("ready");
          return;
        }
        try {
          const { row, data, terrain } = await loadMap(mapId.current);
          ground.current = row.terrain;
          post({ cf: "open", data: { ...data, name: row.name }, terrain });
          setState("ready");
        } catch (err) {
          setState(errText(err));
        }
      } else if (m?.cf === "dirty") unsaved.current = true;
      else if (m?.cf === "save") {
        unsaved.current = false;
        pending.current++;
        chain.current = chain.current.then(async () => {
          try {
            const r = await saveMap({ id: mapId.current ?? undefined, userId, data: m.data, thumb: m.thumb, terrain: m.terrain ?? null, oldTerrain: ground.current });
            mapId.current = r.id;
            ground.current = r.terrain;
            post({ cf: "saved" });
          } catch (err) {
            post({ cf: "error", message: errText(err), ground: !!m.terrain });
          } finally {
            pending.current--;
          }
        });
      } else if (m?.cf === "back") leave();
    };
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current > 0 || unsaved.current) {
        e.preventDefault();
        e.returnValue = ""; // older Safari and Chrome ask only when this is set
      }
    };
    window.addEventListener("message", onMsg);
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("message", onMsg);
      window.removeEventListener("beforeunload", warn);
    };
  }, [userId]);

  return (
    <div className="map-editor">
      <iframe ref={frame} src={`/map-builder/index.html?embed=1${document.documentElement.dataset.theme === "light" ? "&theme=light" : ""}`} title="Map builder" />
      {state !== "ready" && (
        <div className="map-editor-cover" role={state === "loading" ? "status" : "alert"}>
          {state === "loading" ? (
            <p>Opening the map…</p>
          ) : (
            <>
              <p>{state}</p>
              <button type="button" className="btn" onClick={onClose}>
                Back to the Workshop
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
