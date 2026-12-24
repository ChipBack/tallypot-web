import Link from "next/link";
import type { Group } from "@/lib/contract/types";
import {
  addMembers,
  approveOfficerChange,
  openCollection,
  type OfficerSwap,
  proposeOfficerChange,
} from "@/lib/groups/calls";
import { findOpenedCollection } from "@/lib/groups/created";
import {
  DEMO_WAIT,
  type NewCollection,
  targetWarning,
} from "@/lib/groups/new-collection";
import type { Proposal } from "@/lib/groups/proposals";
import {
  waitForMembers,
  waitForOfficer,
  waitForProposal,
} from "@/lib/groups/settled";
import { formatDate, formatDuration } from "@/lib/time";
import type { Action } from "../action-dialog";
import { Amount } from "../ui/amount";
import { Notice } from "../ui/notice";
import { Points } from "../ui/points";
import { AddressList } from "./address-list";
import { SwapFacts } from "./swap-facts";

export function addMembersAction(
  officer: string,
  groupId: number,
  addresses: string[],
): Action {
  const people =
    addresses.length === 1 ? "1 member" : `${addresses.length} members`;
  return {
    title: `Add ${people}?`,
    review: (
      <div className="space-y-4">
        <AddressList addresses={addresses} viewer={officer} />
        <Points>
          <li>Check every address with the person it belongs to.</li>
          <li>They can pay into every collection of this group.</li>
          <li>Members cannot be removed later.</li>
        </Points>
      </div>
    ),
    confirm: `Add ${people}`,
    call: addMembers(officer, groupId, addresses),
    done: async () => {
      await waitForMembers(groupId, addresses);
      return { tone: "success", message: `You added ${people}.` };
    },
  };
}

export function openCollectionAction(
  officer: string,
  groupId: number,
  { member_count }: Group,
  collection: NewCollection,
  /** The latest ledger before this is sent. */
  since: number,
): Action {
  const { title, amount, target, deadline, notice } = collection;
  const warning = targetWarning(amount, target, member_count);
  const facts = [
    ["Each member pays", <Amount key="amount" stroops={amount} />],
    ["Target", <Amount key="target" stroops={target} />],
    ["Deadline", formatDate(deadline)],
    ["Payouts wait", formatDuration(Number(notice))],
  ] as const;
  return {
    title: `Start “${title}”?`,
    review: (
      <div className="space-y-4">
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-3">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        {warning && <Notice tone="warning">{warning}</Notice>}
        {notice === BigInt(DEMO_WAIT) && (
          <Notice tone="warning">
            A wait of 60 seconds is for demos only. Members will not have time
            to take their share back.
          </Notice>
        )}
        <p>You cannot change or cancel a collection once it is open.</p>
      </div>
    ),
    confirm: "Start the collection",
    call: openCollection(officer, groupId, collection),
    done: async (hash) => {
      const id = await findOpenedCollection(groupId, title, { since, hash });
      return {
        tone: "success",
        message: (
          <>
            The collection is open. Members can pay into it now.{" "}
            {id !== undefined && (
              <Link
                href={`/collections/${id}`}
                className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
              >
                Go to collection {id}
              </Link>
            )}
          </>
        ),
      };
    },
  };
}

export function proposeOfficerAction(
  officer: string,
  groupId: number,
  swap: OfficerSwap,
): Action {
  return {
    title: "Ask to replace an officer?",
    review: (
      <div className="space-y-4">
        <SwapFacts swap={swap} viewer={officer} />
        <Points>
          <li>Nothing changes until another officer approves it.</li>
          <li>The officer you want to replace can see this request.</li>
        </Points>
      </div>
    ),
    confirm: "Ask for this change",
    call: proposeOfficerChange(officer, groupId, swap),
    done: async () => {
      await waitForProposal(groupId, officer, swap);
      return {
        tone: "success",
        message:
          "Your request is in. Another officer has 14 days to approve it on this page.",
      };
    },
  };
}

export function approveOfficerAction(
  officer: string,
  groupId: number,
  proposal: Proposal,
): Action {
  return {
    title: "Replace this officer?",
    review: (
      <div className="space-y-4">
        <SwapFacts swap={proposal} viewer={officer} />
        <Points>
          <li>Check the whole new address with the person it belongs to.</li>
          <li>The old officer loses all their rights at once.</li>
          <li>
            If they asked for or approved a payout that is still waiting, that
            payout will fail.
          </li>
        </Points>
      </div>
    ),
    confirm: "Replace the officer",
    call: approveOfficerChange(officer, groupId, proposal),
    done: async () => {
      await waitForOfficer(groupId, proposal.new);
      return {
        tone: "success",
        message: "Done. The new officer has taken over.",
      };
    },
  };
}
