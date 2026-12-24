import type { Collection } from "./contract/types";

/** With more parts than this, the gaps would hide the ring. */
const MAX_PARTS = 36;

/** How to draw a collection as a chip whose parts are its payments. */
export interface ChipRing {
  parts: number;
  /** Parts that are in. */
  filled: number;
  /** Parts after those that were paid in, but have been taken back since. */
  left: number;
}

/**
 * Up to 36 payments, each one gets its own part. More than that share them, and
 * then the ring only shows how close the target is.
 */
export function chipRing({
  total,
  target,
  amount,
  left,
}: Pick<Collection, "total" | "target" | "amount" | "left">): ChipRing {
  const needed = (target + amount - 1n) / amount;
  if (needed > BigInt(MAX_PARTS)) {
    const filled = Number((total * BigInt(MAX_PARTS)) / target);
    return {
      parts: MAX_PARTS,
      // One payment is never nothing. Only a reached target fills the ring.
      filled: Math.min(MAX_PARTS, total > 0n ? Math.max(1, filled) : 0),
      left: 0,
    };
  }
  const parts = Number(needed);
  const paid = Number(total / amount);
  const filled = Math.min(parts, paid - left);
  return { parts, filled, left: Math.min(parts, paid) - filled };
}
