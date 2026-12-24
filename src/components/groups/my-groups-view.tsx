"use client";

import Link from "next/link";
import { useCallback } from "react";
import {
  type GroupSummary,
  loadMyGroups,
  type MyGroups,
} from "@/lib/groups/my-groups";
import { recentGroups } from "@/lib/groups/recent";
import { OpenByNumberForm } from "../open-by-number-form";
import { SignInPanel } from "../sign-in-panel";
import { Button, ButtonLink } from "../ui/button";
import { Card } from "../ui/card";
import { Icon } from "../ui/icon";
import { IconTile } from "../ui/icon-tile";
import { Loading } from "../ui/loading";
import { Notice } from "../ui/notice";
import { Pill } from "../ui/pill";
import { useLoad } from "../use-load";
import { useWallet } from "../wallet-provider";

export function MyGroupsView() {
  const { wallet } = useWallet();
  const address = wallet.status === "signed-in" ? wallet.address : undefined;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">My groups</h1>
      {!address && <SignInPanel />}
      {wallet.status !== "loading" && (
        <GroupLists key={address} address={address} />
      )}
      <OpenByNumberForm kind="group" />
    </div>
  );
}

function GroupLists({ address }: { address: string | undefined }) {
  const { data, error, reload } = useLoad(
    useCallback(() => loadMyGroups(address, recentGroups()), [address]),
  );

  return (
    <>
      {address && (
        <ButtonLink href="/groups/new" className="w-full">
          Create a group
        </ButtonLink>
      )}
      {error && (
        <div className="space-y-4">
          <Notice tone="error">We could not load your groups. {error}</Notice>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
      {!data && !error && <Loading>Loading your groups…</Loading>}
      {data && address && <Mine groups={data} reload={reload} />}
      {data && data.others.length > 0 && (
        <GroupList title="Opened in this browser" groups={data.others} />
      )}
    </>
  );
}

function Mine({
  groups: { mine, state },
  reload,
}: {
  groups: MyGroups;
  reload: () => Promise<void>;
}) {
  return (
    <>
      {state !== "current" && (
        <div className="space-y-3">
          <Notice tone="warning">
            {state === "unavailable"
              ? "We could not load the full list of your groups. "
              : "Our list of groups is behind, so new ones can be missing. "}
            {mine.length > 0
              ? "Below are the ones we know about. You can open any other group by its number."
              : "You may still be in some. Open a group by its number, or use the link an officer sent you."}
          </Notice>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
      {mine.length > 0 && <GroupList title="Your groups" groups={mine} />}
      {mine.length === 0 && state === "current" && (
        <Card className="space-y-2">
          <h2 className="text-lg font-semibold">No groups yet</h2>
          <p className="text-pretty text-muted">
            Create one, or send your wallet address to an officer so they can
            add you.
          </p>
        </Card>
      )}
    </>
  );
}

function GroupList({
  title,
  groups,
}: {
  title: string;
  groups: GroupSummary[];
}) {
  return (
    <section className="space-y-3">
      <h2 className="px-1 text-lg font-medium">{title}</h2>
      <ul className="space-y-3">
        {groups.map(({ id, name, memberCount, isOfficer, isMember }) => (
          <li key={id}>
            <Link
              href={`/groups/${id}`}
              className="glass flex items-center gap-4 rounded-card p-5 transition hover:brightness-125"
            >
              <IconTile icon="groups" tone="brand" />
              <span className="min-w-0 flex-1 space-y-2">
                <span className="block text-lg leading-tight font-medium wrap-anywhere">
                  {name || "Group without a name"}
                </span>
                <span className="block text-sm text-muted">
                  Group {id}, {memberCount}{" "}
                  {memberCount === 1 ? "member" : "members"}
                </span>
                {(isOfficer || isMember) && (
                  <span className="flex flex-wrap gap-2">
                    {isOfficer && (
                      <Pill tone="good" icon="★">
                        You are an officer
                      </Pill>
                    )}
                    {isMember && (
                      <Pill tone="neutral" icon="✓">
                        You are a member
                      </Pill>
                    )}
                  </span>
                )}
              </span>
              <Icon name="next" className="size-5 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
