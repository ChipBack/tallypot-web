"use client";

import { useCallback, useState } from "react";
import { isOver } from "@/lib/closed/rules";
import { type CollectionPageData, loadCollectionPage } from "@/lib/collections";
import { findLivePayout } from "@/lib/payouts/rules";
import { type Action, ActionDialog } from "./action-dialog";
import { StoppedPayout } from "./closed/stopped-payout";
import { CollectionHeading, CollectionSummary } from "./collection-summary";
import { ActivityCard } from "./history/activity-card";
import { MembersPanel } from "./members-panel";
import { NamesNote } from "./names/names-note";
import { NamesProvider } from "./names/names-provider";
import { OfficersPanel } from "./officers-panel";
import { PayoutsPanel } from "./payouts/payouts-panel";
import { RecentPayout } from "./payouts/recent-payout";
import { WaitingPayout } from "./payouts/waiting-payout";
import { SignInPanel } from "./sign-in-panel";
import { Button } from "./ui/button";
import { Loading } from "./ui/loading";
import { Notice } from "./ui/notice";
import { useLoad } from "./use-load";
import { useRefresh } from "./use-refresh";
import { useWallet } from "./wallet-provider";
import { YourPayment } from "./your-payment";

const WAITING_REFRESH_MS = 4_000;
const REFRESH_MS = 15_000;

export function CollectionView({ id }: { id: number }) {
  const { wallet } = useWallet();
  const viewer = wallet.status === "signed-in" ? wallet.address : undefined;
  const [membersPage, setMembersPage] = useState(0);
  const { data, error, reload } = useLoad(
    useCallback(
      () => loadCollectionPage(id, viewer, membersPage),
      [id, viewer, membersPage],
    ),
  );
  const livePayout = data && findLivePayout(data.payouts, data.ledgerTime);
  useRefresh(reload, livePayout ? WAITING_REFRESH_MS : REFRESH_MS);

  if (!data) {
    return error ? (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight">
          Collection {id}
        </h1>
        <Notice tone="error">{error}</Notice>
        <Button variant="secondary" onClick={reload}>
          Try again
        </Button>
      </div>
    ) : (
      <Loading>Loading collection {id}…</Loading>
    );
  }
  // After signing in or out, the last data is still about someone else.
  const isCurrent = data.viewer?.address === viewer;
  return (
    <NamesProvider
      key={data.collection.group_id}
      groupId={data.collection.group_id}
    >
      <CollectionPage
        data={isCurrent ? data : { ...data, viewer: undefined }}
        signedIn={viewer !== undefined}
        stale={error !== undefined}
        reload={reload}
        onMembersPage={setMembersPage}
      />
    </NamesProvider>
  );
}

function CollectionPage({
  data,
  signedIn,
  stale,
  reload,
  onMembersPage,
}: {
  data: CollectionPageData;
  signedIn: boolean;
  stale: boolean;
  reload: () => Promise<void>;
  onMembersPage: (page: number) => void;
}) {
  const [action, setAction] = useState<Action>();
  const livePayout = findLivePayout(data.payouts, data.ledgerTime);

  return (
    <div data-wide className="space-y-6">
      <div className="space-y-2">
        <CollectionHeading data={data} />
        <NamesNote
          belongs={data.viewer?.isOfficer || data.viewer?.isMember}
          groupId={data.collection.group_id}
        />
      </div>
      {stale && (
        <Notice tone="warning">
          We cannot reach the network right now, so this page may be out of
          date. We keep trying.
        </Notice>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          {!livePayout ? (
            <RecentPayout data={data} />
          ) : data.collection.status === "Closed" ? (
            <StoppedPayout payout={livePayout} />
          ) : (
            <WaitingPayout
              data={data}
              payout={livePayout}
              onAction={setAction}
            />
          )}
          <CollectionSummary data={data} />
          <PayoutsPanel data={data} onAction={setAction} />
        </div>
        <div className="space-y-6">
          {/* Nobody can spend the money any more once it is over. */}
          {!isOver(data.collection) && <OfficersPanel data={data} />}
          {!signedIn && <SignInPanel />}
          {signedIn && !data.viewer && (
            <Loading>Looking up your payment…</Loading>
          )}
          {data.viewer && (
            <YourPayment
              data={data}
              viewer={data.viewer}
              onAction={setAction}
            />
          )}
          <MembersPanel
            data={data}
            onAction={setAction}
            onPage={onMembersPage}
          />
          <ActivityCard
            groupId={data.collection.group_id}
            collectionId={data.collection.id}
            viewer={data.viewer?.address}
          />
        </div>
      </div>
      {action && (
        <ActionDialog
          action={action}
          onSettled={reload}
          onClose={() => setAction(undefined)}
        />
      )}
    </div>
  );
}
