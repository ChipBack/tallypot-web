"use client";

import Link from "next/link";
import { useCallback } from "react";
import { loadMyHistory } from "@/lib/history/my-history";
import { OwnMoneyList } from "../history/own-money-list";
import { Card } from "../ui/card";
import { useLoad } from "../use-load";

const SHOWN = 4;

/** The newest money in and out. The rest of the page never waits for it. */
export function LatestMoney({
  address,
  hidden,
}: {
  address: string;
  /** Leaves out the amounts. */
  hidden: boolean;
}) {
  const { data, error, reload } = useLoad(
    useCallback(() => loadMyHistory(address, SHOWN), [address]),
  );
  const events = data?.events.slice(0, SHOWN);

  return (
    <Card aria-labelledby="latest" className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <h2 id="latest" className="text-lg font-medium">
          Money in and out
        </h2>
        <Link
          href="/history"
          className="-my-2 flex min-h-11 items-center text-primary hover:underline"
        >
          See all
        </Link>
      </div>
      {!data && !error && <Waiting />}
      {!data && error && (
        <p className="text-sm text-pretty text-muted">
          We cannot load this list right now. Your money is not affected.{" "}
          <button type="button" className="link min-h-11" onClick={reload}>
            Try again
          </button>
        </p>
      )}
      {events?.length === 0 && (
        <p className="text-sm text-pretty text-muted">
          Nothing yet. When you pay into a collection or send money, it shows
          here.
        </p>
      )}
      {data && events && events.length > 0 && (
        <OwnMoneyList
          events={events}
          titles={data.titles}
          hidden={hidden}
          brief
        />
      )}
    </Card>
  );
}

function Waiting() {
  return (
    <div role="status" className="space-y-1">
      <p className="sr-only">Loading your latest payments…</p>
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="flex min-h-16 items-center gap-4 motion-safe:animate-pulse"
        >
          <span className="size-11 rounded-control bg-raised" />
          <span className="h-3 w-28 rounded-full bg-raised" />
          <span className="ml-auto h-3 w-16 rounded-full bg-raised" />
        </div>
      ))}
    </div>
  );
}
