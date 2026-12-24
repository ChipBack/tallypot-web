import { shortAddress } from "@/lib/address";
import type { WalletEvent } from "@/lib/history/events";
import { describeOwnMoney } from "@/lib/history/wording";
import { HistoryList } from "./history-list";

/** Money that moved in and out of somebody's own wallet. */
export function OwnMoneyList({
  events,
  titles,
  hidden = false,
  brief,
}: {
  events: WalletEvent[];
  /** Collection titles by ID. */
  titles: Map<number, string>;
  /** Leaves out the amounts. */
  hidden?: boolean;
  /** Leaves out the receipts. */
  brief?: boolean;
}) {
  return (
    <HistoryList
      events={events}
      linked
      brief={brief}
      describe={(event) => {
        const { label, sign, amount } = describeOwnMoney(event);
        const isIn = sign === "+";
        return {
          what: whereTo(event, titles),
          detail: label,
          good: isIn,
          amount: hidden ? (
            <span className="text-muted">
              <span className="sr-only">Hidden</span>
              <span aria-hidden="true">•••</span>
            </span>
          ) : (
            <span className={isIn ? "text-success" : ""}>{amount} XLM</span>
          ),
        };
      }}
    />
  );
}

/** The collection, or the other wallet. Names belong to one group, so none here. */
function whereTo(
  { type, collectionId, address }: WalletEvent,
  titles: Map<number, string>,
): string {
  if (collectionId !== undefined) {
    return titles.get(collectionId) || `Collection ${collectionId}`;
  }
  return `${type === "sent" ? "To" : "From"} ${shortAddress(address)}`;
}
