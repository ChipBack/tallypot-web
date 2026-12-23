import type { Collection, CollectionStatus } from "../contract/types";

/** Works out a status the way the contract does. It never stores one. */
export function collectionStatus(
  { total, target, deadline }: Pick<Collection, "total" | "target" | "deadline">,
  now: number,
): CollectionStatus["tag"] {
  if (total >= target) return "Funded";
  return now <= deadline ? "Open" : "Failed";
}
