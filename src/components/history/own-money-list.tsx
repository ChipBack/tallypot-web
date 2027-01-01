import type { ReactNode } from "react";
import type { WalletEvent } from "@/lib/history/events";
import { describeOwnMoney } from "@/lib/history/wording";
import { KnownNamesProvider, useNames } from "../names/names-provider";
import { Address } from "../ui/address";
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
  // Money that went through a collection shows its title instead of a wallet.
  const wallets = events.flatMap(({ collectionId, address }) =>
    collectionId === undefined ? address : [],
  );

  return (
    <KnownNamesProvider needed={wallets.length > 0}>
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
      <UncheckedNames wallets={wallets} />
    </KnownNamesProvider>
  );
}

function UncheckedNames({ wallets }: { wallets: string[] }) {
  const { names } = useNames();
  if (!wallets.some((address) => names?.has(address))) return null;
  return (
    <p className="mt-3 text-sm text-pretty text-muted">
      People type their own names, and nobody checks them. Go by the address.
    </p>
  );
}

/** The collection, or the other wallet. */
function whereTo(
  { type, collectionId, address }: WalletEvent,
  titles: Map<number, string>,
): ReactNode {
  if (collectionId !== undefined) {
    return titles.get(collectionId) || `Collection ${collectionId}`;
  }
  return (
    <>
      {type === "sent" ? "To" : "From"}{" "}
      <Address address={address} viewer={undefined} show="short" />
    </>
  );
}
