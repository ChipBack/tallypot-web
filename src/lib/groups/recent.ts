import { config } from "../config";

/**
 * The groups that somebody created or opened in this browser, newest first.
 * They stay on this device. A new contract starts with an empty list.
 */
const KEY = `chipback:groups:${config.contractId}`;
const MAX_GROUPS = 50;

type Store = Pick<Storage, "getItem" | "setItem">;

// Even looking at `localStorage` throws in a browser that blocks it.
const deviceStore = (): Store => window.localStorage;

export function recentGroups(store?: Store): number[] {
  try {
    const saved: unknown = JSON.parse(
      (store ?? deviceStore()).getItem(KEY) ?? "[]",
    );
    return Array.isArray(saved) ? saved.filter(Number.isInteger) : [];
  } catch {
    return []; // Damaged, or the browser blocks storage.
  }
}

export function rememberGroup(id: number, store?: Store): void {
  const others = recentGroups(store).filter((other) => other !== id);
  try {
    (store ?? deviceStore()).setItem(
      KEY,
      JSON.stringify([id, ...others].slice(0, MAX_GROUPS)),
    );
  } catch {
    // The list is a convenience, so a full or blocked store is not an error.
  }
}
