// Screens that load only when opened (the Wiki, sessions, the Workshop, the Progression tree, damage animations), so
// the first download stays small (docs/code-health.md §3).
//
// After a deploy the old script files are gone: a page left open (a phone in a pocket for a week) that then opens a
// screen asks for a file that no longer exists. `reloadOnStaleChunk` reloads the page once to fetch the new version;
// `LazyScreen` shows a "Reload" box if it still fails (offline), instead of a blank page.
import { Component, lazy, Suspense, type ComponentType, type ReactNode } from "react";

/** `lazy` for a named export: `lazyNamed(() => import("./components/Wiki"), "Wiki")`. */
export function lazyNamed<M, K extends keyof M>(load: () => Promise<M>, name: K) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return lazy(() => load().then((m) => ({ default: m[name] as unknown as ComponentType<any> }))) as unknown as M[K];
}

const RELOADED = "character-forge:chunk-reload";

/** Vite reports a script file it couldn't fetch with `vite:preloadError`: reload once (not in a loop). */
export function reloadOnStaleChunk() {
  window.addEventListener("vite:preloadError", (e) => {
    const last = Number(sessionStorage.getItem(RELOADED) ?? 0);
    if (Date.now() - last < 60_000) return; // reloaded a minute ago and it still fails: let LazyScreen say so
    e.preventDefault();
    sessionStorage.setItem(RELOADED, String(Date.now()));
    location.reload();
  });
}

class LoadBoundary extends Component<{ children: ReactNode; failed?: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.failed !== undefined) return this.props.failed;
    return (
      <div className="auth-page">
        <div className="auth-card stack" role="alert">
          <p>This page couldn't load. Check the connection and reload.</p>
          <button type="button" className="btn primary" onClick={() => location.reload()}>
            Reload
          </button>
        </div>
      </div>
    );
  }
}

/**
 * Wraps a screen that loads on demand: a quiet placeholder while it loads, a Reload box if it can't. `inline`: a
 * piece inside a page (an animation): `fallback` shows while loading and stays if loading fails.
 */
export function LazyScreen({ children, fallback, inline }: { children: ReactNode; fallback?: ReactNode; inline?: boolean }) {
  return (
    <LoadBoundary failed={inline ? (fallback ?? null) : undefined}>
      <Suspense fallback={fallback ?? <div className="lazy-loading" aria-busy="true" />}>{children}</Suspense>
    </LoadBoundary>
  );
}

/** Fetch the screens' code in the background once the first page is up, so opening them later is instant. */
export function prefetchLater(loads: (() => Promise<unknown>)[]) {
  const run = () => loads.forEach((l) => l().catch(() => {}));
  const idle = (window as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
  // Safari has no requestIdleCallback
  if (idle) setTimeout(() => idle(run), 2000);
  else setTimeout(run, 3000);
}
