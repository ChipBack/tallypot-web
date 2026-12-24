import Link from "next/link";
import type { ReactNode } from "react";
import type { HistoryEvent } from "@/lib/history/events";
import { formatDate } from "@/lib/time";
import { ExplorerLink } from "../ui/explorer-link";

/** Events, newest first. The page decides how each one is worded. */
export function HistoryList({
  events,
  titles,
  describe,
}: {
  events: HistoryEvent[];
  /** Collection titles by ID. Leave out on a collection's own page. */
  titles?: Map<number, string>;
  describe: (event: HistoryEvent) => { what: ReactNode; amount: ReactNode };
}) {
  return (
    <ul className="divide-y divide-border">
      {events.map((event) => {
        const { id, collectionId, at, txHash } = event;
        const { what, amount } = describe(event);
        return (
          <li key={id} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-baseline justify-between gap-4">
              <p className="min-w-0 text-pretty">{what}</p>
              <p className="shrink-0 font-semibold">{amount}</p>
            </div>
            {titles && (
              <Link
                href={`/collections/${collectionId}`}
                className="inline-flex min-h-11 items-center text-primary underline underline-offset-4 wrap-anywhere"
              >
                {titles.get(collectionId) || `Collection ${collectionId}`}
              </Link>
            )}
            <div className="flex items-center justify-between gap-4 text-sm text-muted">
              <p>{formatDate(at)}</p>
              <ExplorerLink hash={txHash} short />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
