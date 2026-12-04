import { useSyncExternalStore } from "react";

// Whether the visitor switched the Christmas battle off. Saved in localStorage so it stays off on other
// pages and later visits; kept in memory too, so the switch still works when storage is blocked.
const STORAGE_KEY = "christmas-battle-off";
const CHANGE_EVENT = "christmasbattlechange";

let off: boolean | undefined;

function isBattleOff(): boolean {
  if (off === undefined) {
    try {
      off = localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      off = false;
    }
  }

  return off;
}

export function setBattleOff(value: boolean) {
  off = value;
  try {
    if (value) {
      localStorage.setItem(STORAGE_KEY, "1");
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage blocked: the choice still applies until the page reloads.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

/** False on the server and during hydration, so the first client render matches the server HTML. */
export function useBattleOff(): boolean {
  return useSyncExternalStore(subscribe, isBattleOff, () => false);
}
