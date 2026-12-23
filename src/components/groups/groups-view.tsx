"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useCallback, useState } from "react";
import { listGroups, parseGroupId } from "@/lib/groups/read";
import { SignInPanel } from "../sign-in-panel";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Notice } from "../ui/notice";
import { Pill } from "../ui/pill";
import { TextField } from "../ui/text-field";
import { useLoad } from "../use-load";
import { useWallet } from "../wallet-provider";
import { ButtonLink } from "./button-link";

export function GroupsView() {
  const { wallet } = useWallet();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">My groups</h1>
      {wallet.status === "signed-in" ? (
        <>
          <GroupList key={wallet.address} address={wallet.address} />
          <ButtonLink href="/groups/new">Create a group</ButtonLink>
        </>
      ) : (
        <SignInPanel />
      )}
      <OpenGroupForm />
    </div>
  );
}

function GroupList({ address }: { address: string }) {
  const {
    data: groups,
    error,
    reload,
  } = useLoad(useCallback(() => listGroups(address), [address]));

  if (!groups) {
    return error ? (
      <div className="space-y-4">
        <Notice tone="error">{error}</Notice>
        <Button variant="secondary" onClick={reload}>
          Try again
        </Button>
      </div>
    ) : (
      <Notice tone="info">Loading your groups…</Notice>
    );
  }
  if (groups.length === 0) {
    return (
      <Notice tone="info">
        You are not in a group yet. Create one, or send your wallet address to an
        officer so they can add you.
      </Notice>
    );
  }
  return (
    <ul className="space-y-3">
      {groups.map(({ id, name, role }) => (
        <li key={id}>
          <Link
            href={`/groups/${id}`}
            className="flex min-h-16 items-center justify-between gap-4 rounded-card border border-border bg-surface px-5 py-4 hover:border-control"
          >
            <span className="min-w-0">
              <span className="block text-lg font-semibold wrap-anywhere">
                {name}
              </span>
              <span className="text-sm text-muted">Group {id}</span>
            </span>
            {role === "officer" ? (
              <Pill tone="good" icon="★">
                Officer
              </Pill>
            ) : (
              <Pill tone="neutral" icon="●">
                Member
              </Pill>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function OpenGroupForm() {
  const router = useRouter();
  const [invalid, setInvalid] = useState(false);

  function open(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get("group");
    const id = parseGroupId(String(text));
    setInvalid(id === undefined);
    if (id !== undefined) router.push(`/groups/${id}`);
  }

  return (
    <Card>
      <form onSubmit={open} noValidate className="space-y-4">
        <TextField
          name="group"
          label="Open a group by its number"
          inputMode="numeric"
          error={
            invalid ? "Enter the number an officer gave you, such as 4." : undefined
          }
        />
        <Button type="submit" variant="secondary" className="w-full">
          Open group
        </Button>
      </form>
    </Card>
  );
}
