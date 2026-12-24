"use client";

import { useCallback, useState } from "react";
import { loadMyHistory } from "@/lib/history/my-history";
import { describeOwnMoney } from "@/lib/history/wording";
import { SignedInPage } from "../signed-in-page";
import { Card } from "../ui/card";
import { useLoad } from "../use-load";
import { useRefresh } from "../use-refresh";
import { HistoryList } from "./history-list";
import { HistoryStates } from "./history-states";

const STEP = 20;
const REFRESH_MS = 30_000;

export function HistoryView() {
  return (
    <SignedInPage title="History">
      {(address) => <MyHistory key={address} address={address} />}
    </SignedInPage>
  );
}

function MyHistory({ address }: { address: string }) {
  const [shown, setShown] = useState(STEP);
  const { data, error, reload } = useLoad(
    useCallback(() => loadMyHistory(address, shown), [address, shown]),
  );
  useRefresh(reload, REFRESH_MS);

  return (
    <>
      <p className="text-pretty text-muted">
        Money in and out of your groups&apos; collections. Test money and Send
        money are not listed yet.
      </p>
      <Card aria-label="Your money in and out">
        <HistoryStates
          history={data}
          failed={error !== undefined}
          shown={shown}
          empty="Nothing yet. When you pay into a collection, it shows here a few seconds later."
          onMore={() => setShown(shown + STEP)}
          onRetry={reload}
        >
          {data && (
            <HistoryList
              events={data.events.slice(0, shown)}
              titles={data.titles}
              describe={(event) => {
                const { label, sign, amount } = describeOwnMoney(event);
                return {
                  what: <span className="font-semibold">{label}</span>,
                  amount: (
                    <span
                      className={`tabular-nums ${sign === "+" ? "text-primary" : ""}`}
                    >
                      {amount} XLM
                    </span>
                  ),
                };
              }}
            />
          )}
        </HistoryStates>
      </Card>
    </>
  );
}
