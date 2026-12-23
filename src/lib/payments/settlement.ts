/** A payment that was handed to the relay. */
export interface SentPayment {
  /** Unknown when the relay's reply was lost. */
  hash?: string;
  /** The last ledger in which the network accepts the payment's signature. */
  expiresAtLedger: number;
}

/** What we can ask the network about a payment. */
export interface PaymentRecords {
  transactionStatus(hash: string): Promise<"SUCCESS" | "FAILED" | "NOT_FOUND">;
  latestLedger(): Promise<number>;
  /** Whether the contract has a payment from this member. */
  hasPaid(): Promise<boolean>;
}

export interface PaymentOutcome {
  status: "paid" | "failed";
  hash?: string;
}

/** Servers can be a few ledgers apart, so wait a little past the expiry. */
const LEDGER_MARGIN = 5;

/**
 * Waits until a payment has certainly succeeded or certainly failed. It only
 * ever reads: it never sends the payment again. It ends soon after the signature
 * expires, because the network cannot accept the payment after that.
 */
export async function settlePayment(
  payment: SentPayment,
  records: PaymentRecords,
  wait: () => Promise<void>,
  signal?: AbortSignal,
): Promise<PaymentOutcome> {
  for (;;) {
    signal?.throwIfAborted();
    // A failed read says nothing about the payment, so keep checking.
    const outcome = await checkOnce(payment, records).catch(() => undefined);
    if (outcome) return outcome;
    await wait();
  }
}

async function checkOnce(
  { hash, expiresAtLedger }: SentPayment,
  records: PaymentRecords,
): Promise<PaymentOutcome | undefined> {
  if (hash) {
    const status = await records.transactionStatus(hash);
    if (status === "SUCCESS") return { status: "paid", hash };
    if (status === "FAILED") return { status: "failed", hash };
  }
  // Read the ledger first, so a payment that lands in between is not missed.
  const latestLedger = await records.latestLedger();
  if (await records.hasPaid()) return { status: "paid" };
  if (latestLedger > expiresAtLedger + LEDGER_MARGIN) {
    return { status: "failed" };
  }
  return undefined;
}
