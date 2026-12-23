"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useRef, useState } from "react";
import { createGroup } from "@/lib/groups/calls";
import {
  type GroupProblems,
  MAX_OFFICERS,
  MIN_OFFICERS,
  readGroup,
} from "@/lib/groups/forms";
import { SignInPanel } from "../sign-in-panel";
import { Address } from "../ui/address";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Notice } from "../ui/notice";
import { Points } from "../ui/points";
import { TextField } from "../ui/text-field";
import { useAction } from "../use-action";
import { useWallet } from "../wallet-provider";
import { AddressList } from "./address-list";
import { useDialog } from "./use-dialog";

export function CreateGroupView() {
  const { wallet } = useWallet();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Create a group</h1>
      {wallet.status === "signed-in" ? (
        <CreateGroupForm key={wallet.address} creator={wallet.address} />
      ) : (
        <SignInPanel />
      )}
    </div>
  );
}

function CreateGroupForm({ creator }: { creator: string }) {
  const router = useRouter();
  const [otherOfficers, setOtherOfficers] = useState(MIN_OFFICERS - 1);
  const [problems, setProblems] = useState<GroupProblems>({});
  const checking = useAction();
  const created = useRef<number>(undefined);
  const { open, dialog } = useDialog(
    () => {},
    () =>
      router.push(
        created.current === undefined ? "/groups" : `/groups/${created.current}`,
      ),
  );

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void checking.run(async () => {
      setProblems({});
      const result = await readGroup(form, creator);
      if ("problems" in result) return setProblems(result.problems);
      const { name, officers } = result.group;
      const { call, findId } = createGroup(creator, name, officers);
      open({
        title: `Create “${name}”?`,
        review: (
          <div className="space-y-4">
            <p>Check that each address belongs to the right person.</p>
            <AddressList addresses={officers} viewer={creator} />
            <Points>
              <li>Two of these officers can spend a collection together.</li>
              <li>Replacing an officer later also takes two officers.</li>
            </Points>
          </div>
        ),
        confirm: "Create group",
        call,
        done: async () => {
          created.current = await findId();
          return {
            tone: "success",
            message:
              created.current === undefined ? (
                "Your group was created. It will appear in My groups soon."
              ) : (
                <>
                  Your group was created. It is group {created.current}. Next, add
                  its members.
                </>
              ),
          };
        },
      });
    });
  }

  return (
    <Card>
      <form onSubmit={submit} noValidate className="space-y-6">
        <TextField name="name" label="Group name" error={problems.name} />

        <fieldset className="space-y-5">
          <legend className="text-lg font-semibold">Officers</legend>
          <p className="text-muted">
            A group has {MIN_OFFICERS} to {MAX_OFFICERS} officers. Any two of them
            can spend its money together, so pick different people you trust. They
            can copy their address from their wallet page.
          </p>
          <div className="space-y-2">
            <p className="font-semibold">Officer 1</p>
            <p className="text-sm text-muted">
              <Address address={creator} viewer={creator} />
            </p>
          </div>
          {Array.from({ length: otherOfficers }, (_, index) => (
            <TextField
              key={index}
              name="officer"
              label={`Officer ${index + 2}`}
              error={problems.officers?.[index]}
              autoCapitalize="characters"
              spellCheck={false}
              className="text-base!"
            />
          ))}
          <div className="flex flex-wrap gap-3">
            {otherOfficers + 1 < MAX_OFFICERS && (
              <Button
                variant="secondary"
                onClick={() => setOtherOfficers(otherOfficers + 1)}
              >
                Add another officer
              </Button>
            )}
            {otherOfficers + 1 > MIN_OFFICERS && (
              <Button
                variant="secondary"
                onClick={() => setOtherOfficers(otherOfficers - 1)}
              >
                Remove officer {otherOfficers + 1}
              </Button>
            )}
          </div>
        </fieldset>

        {checking.error && <Notice tone="error">{checking.error}</Notice>}
        <Button type="submit" className="w-full" disabled={checking.pending}>
          {checking.pending ? "Checking…" : "Review"}
        </Button>
        <p className="text-center">
          <Link href="/groups" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">
            Back to my groups
          </Link>
        </p>
      </form>
      {dialog}
    </Card>
  );
}
