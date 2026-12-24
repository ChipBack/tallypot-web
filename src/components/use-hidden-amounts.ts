import { useSyncExternalStore } from "react";

const KEY = "chipback:hide-amounts";
const listeners = new Set<() => void>();
/** For browsers that block storage, where it then lasts until the page closes. */
let fallback = false;

/** Whether this person hides their amounts on this device. */
export function useHiddenAmounts() {
  const hidden = useSyncExternalStore(subscribe, read, () => false);
  return { hidden, toggle: () => write(!hidden) };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "yes";
  } catch {
    return fallback;
  }
}

function write(hidden: boolean) {
  fallback = hidden;
  try {
    if (hidden) window.localStorage.setItem(KEY, "yes");
    else window.localStorage.removeItem(KEY);
  } catch {
    // Kept in `fallback`.
  }
  listeners.forEach((listener) => listener());
}
