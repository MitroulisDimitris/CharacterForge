// Keeps a phone's or tablet's screen on (the Screen Wake Lock API: Android, iPhone from iOS 16.4). Does nothing elsewhere.
import { useEffect } from "react";
import { noHover } from "./pointer";

export function useKeepAwake(on: boolean) {
  useEffect(() => {
    if (!on || !noHover || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    // the lock is lost whenever the page is hidden, so it's asked for again on the way back
    const ask = async () => {
      if (document.visibilityState !== "visible" || (lock && !lock.released)) return;
      try {
        const got = await navigator.wakeLock.request("screen");
        if (gone) void got.release();
        else lock = got;
      } catch {
        /* low battery: the phone says no */
      }
    };
    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release();
    };
  }, [on]);
}
