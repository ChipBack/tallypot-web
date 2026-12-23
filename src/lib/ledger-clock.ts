/**
 * The contract goes by the network's clock, not the phone's, which can be
 * wrong. A ledger's time is a few seconds old when we read it, so the newest
 * reading compared with the phone's clock is the closest one.
 */
let aheadBy = -Infinity;

export function noteLedgerTime(seconds: number): void {
  aheadBy = Math.max(aheadBy, seconds - Date.now() / 1000);
}

/** The network's time now, in seconds. Good enough for a countdown. */
export function estimateLedgerTime(): number {
  return Math.floor(Date.now() / 1000 + (aheadBy === -Infinity ? 0 : aheadBy));
}
