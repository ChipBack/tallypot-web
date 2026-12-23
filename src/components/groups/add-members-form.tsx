"use client";

import { type SubmitEvent, useRef, useState } from "react";
import {
  addressesToAdd,
  type ListedAddress,
  listProblem,
  markKnown,
  MAX_ADDRESSES,
  parseAddressList,
} from "@/lib/groups/addresses";
import { findMembers } from "@/lib/groups/members";
import { findMissingWallets } from "@/lib/groups/missing-wallets";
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
  officers,
  officer,
  onAction,
  onClose,
}: {
  groupId: number;
  officers: string[];
  /** The officer who is adding people. */
  officer: string;
  onAction: (action: Action) => void;
  onClose: () => void;
}) {
  const { pending, error, run } = useAction();
  const field = useRef<HTMLInputElement>(null);
  const [list, setList] = useState<ListedAddress[]>();
  const problem = list && listProblem(list);
  const ready = list && !problem ? addressesToAdd(list) : [];

  function check(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("addresses"));
    void run(async () => {
      const parsed = parseAddressList(text);
      const people = addressesToAdd(parsed);
      const [members, missing] = await Promise.all([
        findMembers(groupId, people),
        findMissingWallets(people),
      ]);
      setList(markKnown(parsed, members, missing));
    });
  }

  function addOfficers() {
    if (!field.current) return;
    const text = field.current.value.trim();
    const others = officers.filter((address) => !text.includes(address));
    field.current.value = [text, ...others].filter(Boolean).join("\n");
    setList(undefined);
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
        ref={field}
        name="addresses"
        label="Wallet addresses"
        rows={5}
        error={problem}
        hint={`Paste up to ${MAX_ADDRESSES}, on separate lines or with spaces or commas between them. People find theirs under My address in the menu.`}
        autoCapitalize="characters"
        spellCheck={false}
        className="text-base!"
      />
      <p className="text-sm text-muted">
        Officers can only pay if they are members too.{" "}
        <button
          type="button"
          className="min-h-11 cursor-pointer text-base text-primary underline underline-offset-4"
          onClick={addOfficers}
        >
          Add all the officers
        </button>
      </p>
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
