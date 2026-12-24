import { config } from "../config";
import type { Collection } from "../contract/types";
import { chipBackShare } from "../payouts/rules";

/**
 * The first contract, which never closes a collection. Once no site uses it any
 * more, delete this and `contractCloses`, and what they switch off.
 */
export const CONTRACT_WITHOUT_CLOSING =
  "CDWAXCB5AY2OYSSHUQ2RS7NHB5HEPT3I2ENMFCZX3W6TAFANI2U5XF3B";

/** Whether chip backs can close a collection on the contract this app uses. */
export function contractCloses(): boolean {
  return config.contractId !== CONTRACT_WITHOUT_CLOSING;
}

type Payments = Pick<Collection, "total" | "amount" | "left">;

/** How many payers have not had their money back. */
export function payersStillIn({ total, amount, left }: Payments): bigint {
  return total / amount - BigInt(left);
}

/**
 * Whether too many payers have left. It counts payments and not the balance,
 * because honest spending lowers the balance too.
 */
export function fellBelowTarget(
  collection: Payments & Pick<Collection, "target">,
): boolean {
  const { total, amount, target } = collection;
  return total >= target && payersStillIn(collection) * amount < target;
}

/** Whether nobody can pay in or spend any more, only get their money back. */
export function isOver({ status }: { status: string }): boolean {
  return status === "Failed" || status === "Closed";
}

/** Whether the collection closes if one more payer chips back. */
export function nextChipBackCloses(
  collection: Payments & Pick<Collection, "target">,
): boolean {
  const next = { ...collection, left: collection.left + 1 };
  return contractCloses() && fellBelowTarget(next);
}

type Refundable = Payments &
  Pick<Collection, "balance"> & { status: string };

/**
 * What the next refund pays. Nothing is ever spent from a collection that missed
 * its target, so there it is the full payment.
 */
export function refundShare(collection: Refundable): bigint {
  return collection.status === "Closed"
    ? chipBackShare(collection)
    : collection.amount;
}

/** Whether every refund still to come is the same, with nothing to round. */
export function sharesAreEqual(collection: Refundable): boolean {
  return (
    collection.status !== "Closed" ||
    payersStillIn(collection) * refundShare(collection) === collection.balance
  );
}

/**
 * What a member who was already refunded got, if the contract's numbers show it.
 * The contract does not keep the amount. But if the others still have all of
 * theirs, nothing was spent, so this member got all of it back too.
 */
export function provenRefund(collection: Refundable): bigint | undefined {
  const { status, amount, balance } = collection;
  if (status !== "Closed") return amount;
  const stillIn = payersStillIn(collection);
  return stillIn > 0n && balance === stillIn * amount ? amount : undefined;
}
