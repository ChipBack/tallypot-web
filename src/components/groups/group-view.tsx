"use client";

import { useCallback, useEffect, useState } from "react";
import type { CallOutcome } from "@/lib/calls/settlement";
import { type GroupPageData, loadGroupPage } from "@/lib/groups/group-page";
import { proposalState } from "@/lib/groups/proposals";
import { rememberGroup } from "@/lib/groups/recent";
import { type Action, ActionDialog } from "../action-dialog";
import { ActivityCard } from "../history/activity-card";
import { NamesNote } from "../names/names-note";
import { NamesProvider, useNames } from "../names/names-provider";
import { YourName } from "../names/your-name";
import { Button } from "../ui/button";
import { Loading } from "../ui/loading";
import { Notice } from "../ui/notice";
import { useLoad } from "../use-load";
import { useRefresh } from "../use-refresh";
import { useWallet } from "../wallet-provider";
import { CollectionsCard } from "./collections-card";
import { GroupMembersCard } from "./group-members-card";
import { GroupOfficersCard } from "./group-officers-card";
import { InviteCard, JoinCard } from "./invite-cards";
import { ProposalCard } from "./proposal-card";

const REFRESH_MS = 15_000;

/** Which form is open. Only one at a time, to keep the page calm. */
export type GroupForm =
  "members" | "officers" | "collection" | "officer" | "name";

/** What every part of the group page gets. */
export interface GroupPartProps {
  data: GroupPageData;
  form: GroupForm | undefined;
  onForm: (form: GroupForm | undefined) => void;
  onAction: (action: Action) => void;
}

export function GroupView({ id }: { id: number }) {
  const { wallet } = useWallet();
  const viewer = wallet.status === "signed-in" ? wallet.address : undefined;
  const [membersPage, setMembersPage] = useState(0);
  const { data, error, reload } = useLoad(
    useCallback(
      () => loadGroupPage(id, viewer, membersPage),
      [id, viewer, membersPage],
    ),
  );
  useRefresh(reload, REFRESH_MS);

  const exists = data !== undefined;
  useEffect(() => {
    if (exists) rememberGroup(id);
  }, [exists, id]);

  if (!data) {
    return error ? (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight">Group {id}</h1>
        <Notice tone="error">{error}</Notice>
        <Button variant="secondary" onClick={reload}>
          Try again
        </Button>
      </div>
    ) : (
      <Loading>Loading group {id}…</Loading>
    );
  }
  // After signing in or out, the last data is still about someone else.
  const isCurrent = data.viewer?.address === viewer;
  return (
    <NamesProvider key={id} groupId={id}>
      <GroupPage
        key={viewer}
        data={isCurrent ? data : { ...data, viewer: undefined }}
        signedIn={viewer !== undefined}
        stale={error !== undefined}
        reload={reload}
        onMembersPage={setMembersPage}
      />
    </NamesProvider>
  );
}

function GroupPage({
  data,
  signedIn,
  stale,
  reload,
  onMembersPage,
}: {
  data: GroupPageData;
  signedIn: boolean;
  stale: boolean;
  reload: () => Promise<void>;
  onMembersPage: (page: number) => void;
}) {
  const [action, setAction] = useState<Action>();
  const [form, setForm] = useState<GroupForm>();
  const { code } = useNames();
  const { group, proposals, viewer, ledgerTime } = data;
  const parts: GroupPartProps = {
    data,
    form,
    onForm: setForm,
    onAction: setAction,
  };
  const belongs = viewer?.isOfficer || viewer?.isMember;

  // A form stays as it was until its call goes through.
  function settled({ status }: CallOutcome) {
    if (status !== "failed") setForm(undefined);
    return reload();
  }

  return (
    <div data-wide className="space-y-6">
      <div className="space-y-2">
        <p className="text-muted">Group {data.id}</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance wrap-anywhere sm:text-4xl">
          {group.name || "Group without a name"}
        </h1>
        <NamesNote belongs={belongs} />
      </div>
      {stale && (
        <Notice tone="warning">
          We cannot reach the network right now, so this page may be out of
          date. We keep trying.
        </Notice>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          {proposals
            .filter((proposal) => {
              return proposalState(proposal, group, ledgerTime) === "open";
            })
            .map((proposal) => (
              <ProposalCard
                key={proposal.proposer}
                data={data}
                proposal={proposal}
                onAction={setAction}
              />
            ))}
          {!belongs && (!signedIn || viewer) && (
            <JoinCard groupId={data.id} address={viewer?.address} />
          )}
          {belongs && (
            <YourName
              groupId={data.id}
              code={code}
              address={viewer.address}
              belongs
            />
          )}
          <CollectionsCard {...parts} />
          {belongs && <InviteCard data={data} />}
        </div>
        <div className="space-y-6">
          <GroupOfficersCard {...parts} />
          <GroupMembersCard {...parts} onPage={onMembersPage} />
          <ActivityCard
            groupId={data.id}
            titles={
              new Map(data.collections.map(({ id, title }) => [id, title]))
            }
            viewer={viewer?.address}
          />
        </div>
      </div>
      {action && (
        <ActionDialog
          action={action}
          onSettled={settled}
          onClose={() => setAction(undefined)}
        />
      )}
    </div>
  );
}
