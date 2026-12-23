/** A contract call that was handed to the relay. */
export interface SentCall {
  /** Unknown when the relay's reply was lost. */
  hash?: string;
  /** The last ledger in which the network can still accept the call. */
  expiresAtLedger: number;
}

/** What we can ask the network about a call. */
export interface CallRecords {
  transactionStatus(hash: string): Promise<"SUCCESS" | "FAILED" | "NOT_FOUND">;
  latestLedger(): Promise<number>;
  /** Whether the network has a record that the call took effect. */
  hasHappened(): Promise<boolean>;
}

export interface CallOutcome {
  /** "unknown" means the records were already gone when we could look. */
  status: "succeeded" | "failed" | "unknown";
  hash?: string;
}

/** Servers can be a few ledgers apart, so wait a little past the expiry. */
const LEDGER_MARGIN = 5;

/**
 * The network keeps the record of a used signature for at least an hour (720
 * ledgers) on testnet. A device that slept for longer cannot tell any more.
 */
const RECORD_LEDGERS = 600;

/**
 * Waits until a call has certainly succeeded or certainly failed. It only ever
 * reads: it never sends the call again. It ends soon after the call expires,
 * because the network cannot accept it after that.
 */
export async function settleCall(
  call: SentCall,
  records: CallRecords,
  wait: () => Promise<void>,
  signal?: AbortSignal,
): Promise<CallOutcome> {
  for (;;) {
    signal?.throwIfAborted();
    // A failed read says nothing about the call, so keep checking.
    const outcome = await checkOnce(call, records).catch(() => undefined);
    if (outcome) return outcome;
    await wait();
  }
}

async function checkOnce(
  { hash, expiresAtLedger }: SentCall,
  records: CallRecords,
): Promise<CallOutcome | undefined> {
  if (hash) {
    const status = await records.transactionStatus(hash);
    if (status === "SUCCESS") return { status: "succeeded", hash };
    if (status === "FAILED") return { status: "failed", hash };
  }
  // Read the ledger first, so a call that lands in between is not missed.
  const latestLedger = await records.latestLedger();
  if (await records.hasHappened()) return { status: "succeeded" };
  if (latestLedger > expiresAtLedger + RECORD_LEDGERS) {
    return { status: "unknown" };
  }
  if (latestLedger > expiresAtLedger + LEDGER_MARGIN) {
    return { status: "failed" };
  }
  return undefined;
}
