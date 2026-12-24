import { formatXlm } from "../money";
import type { HistoryEvent } from "./events";

/** Money that moved in or out of somebody's own wallet. */
const OWN_MONEY: Partial<
  Record<HistoryEvent["type"], { label: string; sign: "+" | "−" }>
> = {
  paid: { label: "Paid in", sign: "−" },
  refunded: { label: "Refunded", sign: "+" },
  chipped_back: { label: "Chipped back", sign: "+" },
  payout_executed: { label: "Payout received", sign: "+" },
};

/** Whether an event moved money in or out of this wallet. */
export function isOwnMoney(event: HistoryEvent, address: string): boolean {
  return event.address === address && event.type in OWN_MONEY;
}

/** What an event did to the wallet it is about, such as "Paid in", "−10". */
export function describeOwnMoney({ type, amount }: HistoryEvent) {
  const own = OWN_MONEY[type];
  if (!own) throw new Error(`${type} does not move a member's money`);
  return { ...own, amount: own.sign + formatXlm(amount) };
}

/** The words before and after the address, if there is one, for everyone in the group. */
export const ACTIVITY: Record<
  HistoryEvent["type"],
  { before?: string; after?: string }
> = {
  paid: { after: "paid in" },
  refunded: { after: "got a refund" },
  chipped_back: { after: "chipped back" },
  payout_requested: { before: "An officer asked for a payout to" },
  payout_approved: { before: "A payout was approved for" },
  payout_executed: { before: "A payout was sent to" },
  payout_failed: { before: "A payout failed for" },
  payout_cancelled: { before: "A payout was cancelled for" },
  collection_closed: { before: "The collection closed. Left to give back:" },
};
