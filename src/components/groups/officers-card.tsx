"use client";

import { approveOfficerChange, waitForOfficer } from "@/lib/groups/calls";
import type { PendingChange } from "@/lib/groups/read";
import { formatDate } from "@/lib/time";
import { Address } from "../ui/address";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Notice } from "../ui/notice";
import { AddressList } from "./address-list";
import { ChangeSummary } from "./change-summary";
import { useDialog } from "./use-dialog";

export function OfficersCard({
  groupId,
  officers,
  viewer,
  changes,
  onChanged,
}: {
  groupId: number;
  officers: string[];
  viewer: string | undefined;
  changes: { data?: PendingChange[]; error?: string };
  onChanged: () => Promise<void>;
}) {
  const { open, dialog } = useDialog(onChanged);

  function approve(change: PendingChange, officer: string) {
    open({
      title: "Approve this change?",
      review: (
        <div className="space-y-4">
          <p>Check both addresses with the people themselves.</p>
          <ChangeSummary
            old={change.old}
            replacement={change.new}
            viewer={viewer}
          />
          <p>It happens at once. The new officer can then help spend money.</p>
        </div>
      ),
      confirm: "Approve change",
      call: approveOfficerChange(officer, groupId, change),
      done: async () => {
        await waitForOfficer(groupId, change.new);
        return { tone: "success", message: "The officer was replaced." };
      },
    });
  }

  return (
    <Card aria-labelledby="officers" className="space-y-5">
      <h2 id="officers" className="text-xl font-bold tracking-tight">
        Officers
      </h2>
      <Notice tone="warning">
        Any two officers can spend a collection together. Before you pay, check
        that these are different people you trust. ChipBack cannot tell if one
        person holds several of these wallets.
      </Notice>
      <AddressList addresses={officers} viewer={viewer} />

      {changes.error && <Notice tone="error">{changes.error}</Notice>}
      {changes.data?.map((change) => (
        <div
          key={change.proposer}
          className="space-y-4 border-t border-border pt-5"
        >
          <h3 className="font-semibold">Proposed officer change</h3>
          <ChangeSummary
            old={change.old}
            replacement={change.new}
            viewer={viewer}
          />
          <p className="text-sm text-muted">
            Proposed by{" "}
            <Address address={change.proposer} viewer={viewer} short />. It can be
            approved until {formatDate(change.expires_at)}.
          </p>
          {viewer && canApprove(change, officers, viewer) ? (
            <Button className="w-full" onClick={() => approve(change, viewer)}>
              Review and approve
            </Button>
          ) : (
            <p className="text-sm">Waiting for another officer to approve it.</p>
          )}
        </div>
      ))}
      {dialog}
    </Card>
  );
}

function canApprove(
  { proposer, old }: PendingChange,
  officers: string[],
  viewer: string,
): boolean {
  return officers.includes(viewer) && viewer !== proposer && viewer !== old;
}
