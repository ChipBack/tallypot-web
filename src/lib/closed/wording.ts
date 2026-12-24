import type { Collection } from "../contract/types";
import { payersStillIn } from "./rules";

/** Why a collection closed, and what happens to the money. */
export function closedText(
  collection: Pick<Collection, "total" | "amount" | "left">,
): string {
  const why =
    "This collection is closed. Someone chipped back and it fell below its target,";
  return payersStillIn(collection) > 0n
    ? `${why} so everyone still in is getting their share back.`
    : `${why} so everyone got their share back.`;
}

/** Before a chip back that closes the collection. */
export const CLOSES_COLLECTION = {
  what: "This will close the collection.",
  then: "This payout cannot be sent, and everyone will get their share back.",
};

/** Before paying. It follows how a member can chip back. */
export const CAN_CLOSE =
  "If too many people do that, the collection closes and everyone else gets their share back.";
