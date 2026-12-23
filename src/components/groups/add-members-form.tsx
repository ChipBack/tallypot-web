"use client";

import { type SubmitEvent, useState } from "react";
import {
  addressesToAdd,
  type ListedAddress,
  listProblem,
  markMembers,
  MAX_ADDRESSES,
  parseAddressList,
} from "@/lib/groups/addresses";
import { findMembers } from "@/lib/groups/members";
import type { Action } from "../action-dialog";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { Pill } from "../ui/pill";
import { TextField } from "../ui/text-field";
import { useAction } from "../use-action";
import { addMembersAction } from "./group-actions";

const STATUS = {
  new: { label: "Ready to add", icon: "✓", tone: "good" },
  repeated: { label: "Repeated, left out", icon: "–", tone: "neutral" },
  member: { label: "Already a member", icon: "–", tone: "neutral" },
  invalid: { label: "Not right", icon: "✕", tone: "bad" },
} as const;

export function AddMembersForm({
  groupId,
  officer,
  onAction,
  onClose,
}: {
  groupId: number;
  officer: string;
  onAction: (action: Action) => void;
  onClose: () => void;
}) {
  const { pending, error, run } = useAction();
  const [list, setList] = useState<ListedAddress[]>();
  const problem = list && listProblem(list);
  const ready = list && !problem ? addressesToAdd(list) : [];

  function check(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("addresses"));
    void run(async () => {
      const parsed = parseAddressList(text);
      const members = await findMembers(groupId, addressesToAdd(parsed));
      setList(markMembers(parsed, members));
    });
  }

  return (
    <form
      onSubmit={check}
      // The result below is about the old text.
      onChange={() => setList(undefined)}
      noValidate
      aria-labelledby="add-members"
      className="space-y-5 border-y border-border py-5"
    >
      <h3 id="add-members" className="text-lg font-semibold">
        Add members
      </h3>
      <TextField
        name="addresses"
        label="Wallet addresses"
        rows={5}
        error={problem}
        hint={`Paste up to ${MAX_ADDRESSES}, on separate lines or with spaces or commas between them. Officers who want to pay need to be added too, and that includes you.`}
        autoCapitalize="characters"
        spellCheck={false}
        className="text-base!"
      />
      {error && <Notice tone="error">{error}</Notice>}
      {list && list.length > 0 && <CheckedList list={list} />}
      {list && !problem && ready.length === 0 && (
        <Notice tone="info">Everyone in this list is already a member.</Notice>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {ready.length > 0 ? (
          <Button
            onClick={() => onAction(addMembersAction(officer, groupId, ready))}
          >
            Continue with {ready.length}
          </Button>
        ) : (
          <Button type="submit" disabled={pending}>
            {pending ? "Checking…" : "Check addresses"}
          </Button>
        )}
        <Button variant="secondary" disabled={pending} onClick={onClose}>
          Close
        </Button>
      </div>
    </form>
  );
}

function CheckedList({ list }: { list: ListedAddress[] }) {
  return (
    <ul
      aria-label="Checked addresses"
      className="divide-y divide-border border-y border-border"
    >
      {list.map(({ address, status, problem }, index) => {
        const { label, ...style } = STATUS[status];
        return (
          <li key={index} className="space-y-2 py-3">
            <p className="text-sm break-all">{address}</p>
            <Pill {...style}>{label}</Pill>
            {problem && <p className="text-sm text-danger">{problem}</p>}
          </li>
        );
      })}
    </ul>
  );
}
