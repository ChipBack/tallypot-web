"use client";

import { useCallback, useState } from "react";
import { fetchGroupPage } from "@/lib/history/events";
import { loadHistory } from "@/lib/history/history";
import { describeActivity } from "@/lib/history/wording";
import { Address } from "../ui/address";
import { Amount } from "../ui/amount";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { useLoad } from "../use-load";
import { useRefresh } from "../use-refresh";
import { HistoryList } from "./history-list";
import { HistoryStates } from "./history-states";

const STEP = 10;
const REFRESH_MS = 15_000;

interface ActivityProps {
  groupId: number;
  /** Shows only what happened in this collection. */
  collectionId?: number;
  /** Collection titles by ID, for a list about more than one. */
  titles?: Map<number, string>;
  viewer: string | undefined;
}

/**
 * What happened in a group or collection. It comes from the backend, unlike the
 * rest of the page, so it stays closed and asks for nothing until someone opens it.
 */
export function ActivityCard(props: ActivityProps) {
  const [open, setOpen] = useState(false);

  return (
    <Card aria-labelledby="activity" className="space-y-4">
      <div>
        <h2 id="activity" className="text-lg font-medium">
          Activity
        </h2>
        <p className="text-muted">Payments, refunds and payouts so far</p>
      </div>
      {open && <Activity {...props} />}
      <Button
        variant="secondary"
        className="w-full"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Hide activity" : "Show activity"}
      </Button>
    </Card>
  );
}

function Activity({ groupId, collectionId, titles, viewer }: ActivityProps) {
  const [shown, setShown] = useState(STEP);
  const { data, error, reload } = useLoad(
    useCallback(
      () =>
        loadHistory(
          (before) => fetchGroupPage(groupId, before),
          shown,
          (event) =>
            collectionId === undefined || event.collectionId === collectionId,
        ),
      [groupId, collectionId, shown],
    ),
  );
  useRefresh(reload, REFRESH_MS);

  return (
    <HistoryStates
      history={data}
      failed={error !== undefined}
      shown={shown}
      empty="Nothing has happened yet."
      onMore={() => setShown(shown + STEP)}
      onRetry={reload}
    >
      {data && (
        <HistoryList
          events={data.events.slice(0, shown)}
          linked={titles !== undefined}
          describe={(event) => {
            const { address, amount, collectionId } = event;
            const { by, before, after } = describeActivity(event);
            return {
              what: (
                <>
                  {by && <Address address={by} viewer={viewer} show="inline" />}{" "}
                  {before}{" "}
                  {address && (
                    <Address address={address} viewer={viewer} show="inline" />
                  )}{" "}
                  {after}
                </>
              ),
              detail:
                titles &&
                (titles.get(collectionId) || `Collection ${collectionId}`),
              amount: <Amount stroops={amount} />,
            };
          }}
        />
      )}
    </HistoryStates>
  );
}
