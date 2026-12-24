import { formatXlm } from "../money";
import type { GroupEvent, WalletEvent } from "./events";

/** Money that moved in or out of somebody's own wallet. */
const OWN_MONEY: Record<
  WalletEvent["type"],
  { label: string; sign: "+" | "−" }
> = {
  paid: { label: "Paid in", sign: "−" },
  refunded: { label: "Refunded", sign: "+" },
  chipped_back: { label: "Chipped back", sign: "+" },
  payout_executed: { label: "Payout received", sign: "+" },
  sent: { label: "Sent", sign: "−" },
  received: { label: "Received", sign: "+" },
};

/** What an event did to the wallet it is about, such as "Paid in", "−10". */
export function describeOwnMoney({
  type,
  amount,
}: Pick<WalletEvent, "type" | "amount">) {
  const own = OWN_MONEY[type];
  return { ...own, amount: own.sign + formatXlm(amount) };
}

/** The words around the address, if there is one, for everyone in the group. */
const ACTIVITY: Record<
  GroupEvent["type"],
  {
    before?: string;
    after?: string;
    /** Instead of `before`, after the officer who did it. */
    officer?: string;
  }
> = {
  paid: { after: "paid in" },
  refunded: { after: "got a refund" },
  chipped_back: { after: "chipped back" },
  payout_requested: {
    before: "An officer asked for a payout to",
    officer: "asked for a payout to",
  },
  payout_approved: {
    before: "A payout was approved for",
    officer: "approved a payout to",
  },
  payout_executed: { before: "A payout was sent to" },
  payout_failed: { before: "A payout failed for" },
  payout_cancelled: { before: "A payout was cancelled for" },
  collection_closed: { before: "The collection closed. Left to give back:" },
};

/** An event in words. With `by`, the sentence starts with that officer. */
export function describeActivity({
  type,
  by,
}: Pick<GroupEvent, "type" | "by">): {
  by?: string;
  before?: string;
  after?: string;
} {
  const { before, after, officer } = ACTIVITY[type];
  return by && officer ? { by, before: officer, after } : { before, after };
}
