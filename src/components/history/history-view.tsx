"use client";

import { useCallback, useState } from "react";
import { loadMyHistory } from "@/lib/history/my-history";
import { SignedInPage } from "../signed-in-page";
import { Card } from "../ui/card";
import { useLoad } from "../use-load";
import { useRefresh } from "../use-refresh";
import { HistoryStates } from "./history-states";
import { OwnMoneyList } from "./own-money-list";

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
        Money you paid, sent or got through ChipBack. Test money is not listed,
        and older entries can be missing.
      </p>
      <Card aria-label="Your money in and out">
        <HistoryStates
          history={data}
          failed={error !== undefined}
          shown={shown}
          empty="Nothing yet. When you pay into a collection or send money, it shows here a few seconds later."
          onMore={() => setShown(shown + STEP)}
          onRetry={reload}
        >
          {data && (
            <OwnMoneyList
              events={data.events.slice(0, shown)}
              titles={data.titles}
            />
          )}
        </HistoryStates>
      </Card>
    </>
  );
}
