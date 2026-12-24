import { config } from "../config";

/**
 * Which wallet this device gets alerts for. The browser only knows that it has a
 * subscription, not whose alerts we send to it.
 */
export interface SavedAlerts {
  address: string;
  /** The subscription we registered. The browser can replace it at any time. */
  endpoint: string;
  /** The server key it was made with. */
  key: string;
}

const KEY = `chipback:alerts:${config.contractId}`;

export function savedAlerts(): SavedAlerts | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return typeof saved?.address === "string" ? saved : undefined;
  } catch {
    return undefined; // Damaged, or the browser blocks storage.
  }
}

/** Throws if it cannot be saved, because then nobody could see that alerts are on. */
export function saveAlerts(alerts: SavedAlerts): void {
  localStorage.setItem(KEY, JSON.stringify(alerts));
}

export function forgetAlerts(): void {
  localStorage.removeItem(KEY);
}
