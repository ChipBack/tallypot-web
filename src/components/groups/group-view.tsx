"use client";

import { useCallback, useState } from "react";
import type { Group } from "@/lib/contract/types";
import {
  getGroup,
  getPendingChanges,
  listCollections,
} from "@/lib/groups/read";
import { SignInPanel } from "../sign-in-panel";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { useLoad } from "../use-load";
import { useWallet } from "../wallet-provider";
import { AddMembersForm } from "./add-members-form";
import { CollectionsCard } from "./collections-card";
import { MembersCard } from "./members-card";
import { OfficersCard } from "./officers-card";
import { OpenCollectionForm } from "./open-collection-form";
import { ReplaceOfficerForm } from "./replace-officer-form";

export function GroupView({ id }: { id: number }) {
  const {
    data: group,
    error,
    reload,
  } = useLoad(useCallback(() => getGroup(id), [id]));

  if (!group) {
    return error ? (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight">Group {id}</h1>
        <Notice tone="error">{error}</Notice>
        <Button variant="secondary" onClick={reload}>
          Try again
        </Button>
      </div>
    ) : (
      <Notice tone="info">Loading group {id}…</Notice>
    );
  }
  return <GroupDetails id={id} group={group} error={error} reload={reload} />;
}

function GroupDetails({
  id,
  group,
  error,
  reload,
}: {
  id: number;
  group: Group;
  error: string | undefined;
  reload: () => Promise<void>;
}) {
  const { wallet } = useWallet();
  const viewer = wallet.status === "signed-in" ? wallet.address : undefined;
  const { officers } = group;
  const isOfficer = viewer !== undefined && officers.includes(viewer);
  const collections = useLoad(useCallback(() => listCollections(id), [id]));
  const changes = useLoad(
    useCallback(() => getPendingChanges(id, officers), [id, officers]),
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-muted">Group {id}</p>
        <h1 className="text-3xl font-bold tracking-tight text-balance wrap-anywhere">
          {group.name}
        </h1>
      </div>
      {error && <Notice tone="error">{error}</Notice>}

      {isOfficer && (
        <OfficerTools
          key={viewer}
          id={id}
          group={group}
          officer={viewer}
          reload={reload}
          reloadCollections={collections.reload}
          reloadChanges={changes.reload}
        />
      )}
      <CollectionsCard {...collections} />
      <OfficersCard
        groupId={id}
        officers={officers}
        viewer={viewer}
        changes={changes}
        onChanged={reload}
      />
      <MembersCard
        groupId={id}
        memberCount={group.member_count}
        viewer={viewer}
      />
      {!viewer && <SignInPanel />}
    </div>
  );
}

const TOOLS = {
  collection: "Open a collection",
  members: "Add members",
  officer: "Replace an officer",
} as const;

function OfficerTools({
  id,
  group,
  officer,
  reload,
  reloadCollections,
  reloadChanges,
}: {
  id: number;
  group: Group;
  officer: string;
  reload: () => Promise<void>;
  reloadCollections: () => Promise<void>;
  reloadChanges: () => Promise<void>;
}) {
  const [tool, setTool] = useState<keyof typeof TOOLS>();
  const close = () => setTool(undefined);
  const common = { groupId: id, group, officer, onClose: close };

  if (tool === "collection") {
    return <OpenCollectionForm {...common} onChanged={reloadCollections} />;
  }
  if (tool === "members") {
    return <AddMembersForm {...common} onChanged={reload} />;
  }
  if (tool === "officer") {
    return <ReplaceOfficerForm {...common} onChanged={reloadChanges} />;
  }
  return (
    <div className="grid gap-3">
      {Object.entries(TOOLS).map(([name, label]) => (
        <Button
          key={name}
          variant={name === "collection" ? "primary" : "secondary"}
          onClick={() => setTool(name as keyof typeof TOOLS)}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
