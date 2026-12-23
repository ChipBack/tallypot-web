import { config } from "../config";

/**
 * The groups that somebody created or opened in this browser, newest first.
 * They stay on this device. A new contract starts with an empty list.
 */
const KEY = `chipback:groups:${config.contractId}`;
const MAX_GROUPS = 50;

type Store = Pick<Storage, "getItem" | "setItem">;

export function recentGroups(store: Store = window.localStorage): number[] {
  try {
    const saved: unknown = JSON.parse(store.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter(Number.isInteger) : [];
  } catch {
    return []; // Damaged, or the browser blocks storage.
  }
}

export function rememberGroup(
  id: number,
  store: Store = window.localStorage,
): void {
  const others = recentGroups(store).filter((other) => other !== id);
  try {
    store.setItem(KEY, JSON.stringify([id, ...others].slice(0, MAX_GROUPS)));
  } catch {
    // The list is a convenience, so a full or blocked store is not an error.
  }
}
