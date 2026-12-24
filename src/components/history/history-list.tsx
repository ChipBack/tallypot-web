import Link from "next/link";
import type { ReactNode } from "react";
import type { GroupEvent, WalletEvent } from "@/lib/history/events";
import { formatDate } from "@/lib/time";
import { ExplorerLink } from "../ui/explorer-link";
import type { IconName } from "../ui/icon";
import { IconTile } from "../ui/icon-tile";

const ICONS: Record<(GroupEvent | WalletEvent)["type"], IconName> = {
  paid: "up",
  refunded: "return",
  chipped_back: "return",
  collection_closed: "return",
  payout_requested: "clock",
  payout_approved: "check",
  payout_executed: "down",
  payout_failed: "cross",
  payout_cancelled: "minus",
  sent: "up",
  received: "down",
};

interface Row {
  what: ReactNode;
  /** A few words before the date. */
  detail?: ReactNode;
  amount: ReactNode;
  /** Whether it brought the reader money. */
  good?: boolean;
}

/** Events, newest first. The page decides how each one is worded. */
export function HistoryList<Event extends GroupEvent | WalletEvent>({
  events,
  describe,
  linked = false,
  brief = false,
}: {
  events: Event[];
  describe: (event: Event) => Row;
  /** Makes each row open its collection, if it has one. */
  linked?: boolean;
  /** Leaves out the receipts. */
  brief?: boolean;
}) {
  return (
    <ul className="space-y-1">
      {events.map((event) => {
        const { id, type, collectionId, at, txHash } = event;
        const { what, detail, amount, good } = describe(event);
        return (
          <li
            key={id}
            className="relative -mx-2 flex min-h-16 items-center gap-3 rounded-control p-2 has-[.row-link:hover]:bg-raised/60 sm:gap-4"
          >
            <IconTile icon={ICONS[type]} tone={good ? "good" : "neutral"} />
            {/* The amount goes below when large text leaves no room beside it. */}
            <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
              <div className="min-w-0 flex-[1_1_5rem]">
                <p className="font-medium text-pretty wrap-anywhere">
                  {linked && collectionId !== undefined ? (
                    // Covers the whole row, except the receipt.
                    <Link
                      href={`/collections/${collectionId}`}
                      className="row-link after:absolute after:inset-0 after:rounded-control"
                    >
                      {what}
                    </Link>
                  ) : (
                    what
                  )}
                </p>
                <p className="text-sm text-pretty text-muted">
                  {detail && <>{detail} · </>}
                  {formatDate(at)}
                </p>
              </div>
              <div className="shrink-0 self-start text-right">
                <p className="font-medium tabular-nums">{amount}</p>
                {!brief && (
                  <div className="relative -my-2.5 text-sm">
                    <ExplorerLink hash={txHash} short />
                  </div>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
