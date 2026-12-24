import { contractCloses, fellBelowTarget } from "../closed/rules";
import type { Collection, CollectionStatus } from "../contract/types";

/**
 * Works out a status the way the contract does. It never stores one. Where the
 * contract has already told us the status, use that instead.
 */
export function collectionStatus(
  collection: Pick<
    Collection,
    "total" | "target" | "deadline" | "amount" | "left"
  >,
  now: number,
): CollectionStatus["tag"] {
  if (collection.total >= collection.target) {
    return contractCloses() && fellBelowTarget(collection)
      ? "Closed"
      : "Funded";
  }
  return now <= collection.deadline ? "Open" : "Failed";
}
