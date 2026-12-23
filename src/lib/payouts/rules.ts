import type { Collection, Group } from "../contract/types";
import type { PayoutDetails } from "./payouts";

// These copy the contract's rules so that the page only offers what would work.
// The contract still decides.

export type PayoutPhase =
  | "requested"
  /** Approved, and members still have time to leave. */
  | "waiting"
  /** The wait is over, so anyone can have it paid. */
  | "ready"
  | "expired"
  | "paid"
  | "failed"
  | "cancelled";

/** The contract never changes the status of a request that ran out of time. */
export function payoutPhase(
  {
    status,
    payable_at,
    expires_at,
  }: Pick<PayoutDetails, "status" | "payable_at" | "expires_at">,
  now: number,
): PayoutPhase {
  if (status === "Executed") return "paid";
  if (status === "Failed") return "failed";
  if (status === "Cancelled") return "cancelled";
  if (now > expires_at) return "expired";
  if (status === "Pending" || payable_at === null) return "requested";
  return now < payable_at ? "waiting" : "ready";
}

/** The one approved payout that has not been paid yet, if there is one. */
export function findLivePayout(
  payouts: PayoutDetails[],
  now: number,
): PayoutDetails | undefined {
  return payouts.find((payout) =>
    ["waiting", "ready"].includes(payoutPhase(payout, now)),
  );
}

/**
 * What a payer gets if they leave now: an equal share of what is left, rounded
 * down. The last one out gets the rest.
 */
export function chipBackShare({
  total,
  amount,
  left,
  balance,
}: Pick<Collection, "total" | "amount" | "left" | "balance">): bigint {
  const stillIn = total / amount - BigInt(left);
  return stillIn > 0n ? balance / stillIn : 0n;
}

interface Funds {
  collection: Pick<Collection, "balance">;
  group: Pick<Group, "officers">;
}

/** Why this officer cannot approve a request, or undefined if they can. */
export function approvalProblem(
  payout: PayoutDetails,
  officer: string,
  { collection, group }: Funds,
  livePayout: PayoutDetails | undefined,
): string | undefined {
  if (officer === payout.requested_by) {
    return "You asked for this, so another officer has to approve it.";
  }
  if (officer === payout.payee) {
    return "You would be paid, so another officer has to approve it.";
  }
  if (!group.officers.includes(payout.requested_by)) {
    return "The person who asked is no longer an officer, so nobody can approve it.";
  }
  if (payout.amount > collection.balance) {
    return "The collection does not have this much money left.";
  }
  if (livePayout) {
    return "Another approved payout has to finish first.";
  }
  return undefined;
}

export type SendingProblem = "not-enough-money" | "officer-replaced";

/** Why an approved payout would fail if it were sent now. */
export function sendingProblem(
  payout: PayoutDetails,
  { collection, group }: Funds,
): SendingProblem | undefined {
  if (!signersAreOfficers(payout, group)) return "officer-replaced";
  return payout.amount > collection.balance ? "not-enough-money" : undefined;
}

/**
 * Why a payout failed. The contract does not record it. A payout that both
 * officers can still sign for can only have failed because members left. If one
 * was replaced, we do not know whether that was before or after.
 */
export function failureReason(
  payout: PayoutDetails,
  group: Pick<Group, "officers">,
): SendingProblem | undefined {
  return signersAreOfficers(payout, group) ? "not-enough-money" : undefined;
}

function signersAreOfficers(
  { requested_by, approved_by }: PayoutDetails,
  { officers }: Pick<Group, "officers">,
): boolean {
  return (
    officers.includes(requested_by) &&
    approved_by !== null &&
    officers.includes(approved_by)
  );
}

/** Only the person who asked can cancel, even after being replaced. */
export function canCancel(
  payout: PayoutDetails,
  viewer: string | undefined,
  now: number,
): boolean {
  return (
    viewer === payout.requested_by &&
    ["requested", "waiting", "ready"].includes(payoutPhase(payout, now))
  );
}

/** The contract counts bytes, so an accent or emoji takes more than one. */
const MAX_NOTE_BYTES = 64;

export function noteProblem(note: string): string | undefined {
  if (!note) return "Say what the money is for, so members can judge it.";
  if (new TextEncoder().encode(note).length > MAX_NOTE_BYTES) {
    return "That is too long. Use about 60 letters or fewer.";
  }
  return undefined;
}
