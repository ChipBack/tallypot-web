/**
 * A signed call that may have been sent. It stays on this device until the person
 * has been told how it ended, even if they close the dialog or the page.
 */
export interface UnsettledCall {
  /** Where the network records that the signature was used. */
  signature: string;
  expiresAtLedger: number;
  /** About when the result is certain, in milliseconds. */
  knownBy: number;
  /** What it was, for a call that could be mixed up with a later one. */
  what?: string;
}

type Calls = Record<string, UnsettledCall>;

const KEY = "chipback:unsettled";
/** By then nobody mixes it up with what they are doing now. */
const KEEP_MS = 24 * 60 * 60_000;

/** Used when the browser blocks storage, or it is full. */
let unsaved: Calls | undefined;

export function findUnsettled(key: string): UnsettledCall | undefined {
  return readCalls()[key];
}

export function keepUnsettled(key: string, call: UnsettledCall): void {
  writeCalls({ ...readCalls(), [key]: call });
}

/** Forgets this call, but not a later one that took its place. */
export function forgetUnsettled(key: string, signature: string): void {
  const { [key]: call, ...others } = readCalls();
  if (call?.signature === signature) writeCalls(others);
}

function readCalls(): Calls {
  const calls = unsaved ?? readSaved();
  return Object.fromEntries(
    Object.entries(calls).filter(
      ([, { knownBy }]) => knownBy > Date.now() - KEEP_MS,
    ),
  );
}

function readSaved(): Calls {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Calls;
  } catch {
    return {}; // Damaged, or the browser blocks storage.
  }
}

function writeCalls(calls: Calls): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(calls));
    unsaved = undefined;
  } catch {
    unsaved = calls;
  }
}
