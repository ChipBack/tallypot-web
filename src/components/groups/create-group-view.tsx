"use client";

import { useRouter } from "next/navigation";
import { type SubmitEvent, useRef, useState } from "react";
import { otherOfficerProblems } from "@/lib/groups/addresses";
import { findMissingWallets } from "@/lib/groups/missing-wallets";
import { rememberGroup } from "@/lib/groups/recent";
import { rpcServer } from "@/lib/stellar";
import { textProblem } from "@/lib/text";
import { type Action, ActionDialog } from "../action-dialog";
import { SignInPanel } from "../sign-in-panel";
import { Address } from "../ui/address";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Notice } from "../ui/notice";
import { TextField } from "../ui/text-field";
import { useAction } from "../use-action";
import { useWallet } from "../wallet-provider";
import { createGroupAction } from "./create-group-action";
import { useFieldProblems } from "./use-field-problems";

const OTHER_OFFICERS = [
  { name: "officer-2", label: "Officer 2" },
  { name: "officer-3", label: "Officer 3" },
  { name: "officer-4", label: "Officer 4 (optional)" },
  { name: "officer-5", label: "Officer 5 (optional)" },
];

export function CreateGroupView() {
  const { wallet } = useWallet();

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">
          Create a group
        </h1>
        <p className="text-lg text-pretty text-muted">
          Officers add members and open collections, and any two of them can
          send the group&apos;s money out. Agree with the whole group on who
          they are before you create it.
        </p>
      </div>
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
  const { pending, error, run } = useAction();
  const { problems, setProblems, clearProblem } = useFieldProblems();
  const [action, setAction] = useState<Action>();
  const created = useRef<number>(undefined);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (field: string) => String(form.get(field)).trim();
    const name = read("name");
    const others = OTHER_OFFICERS.map((field) => read(field.name));

    void run(async () => {
      const missing = await findMissingWallets(others);
      const found: Record<string, string | undefined> = {
        name: textProblem(name, "Give the group a name."),
      };
      otherOfficerProblems(creator, others, missing).forEach(
        (problem, index) => {
          found[OTHER_OFFICERS[index]!.name] = problem;
        },
      );
      setProblems(found);
      if (Object.values(found).some(Boolean)) return;

      const { sequence } = await rpcServer.getLatestLedger();
      setAction(
        createGroupAction({
          creator,
          name,
          others: others.filter(Boolean),
          since: sequence,
          onCreated: (id) => {
            created.current = id;
            rememberGroup(id);
          },
        }),
      );
    });
  }

  function close() {
    setAction(undefined);
    if (created.current !== undefined)
      router.push(`/groups/${created.current}`);
  }

  return (
    <Card>
      <form
        onSubmit={submit}
        onChange={clearProblem}
        noValidate
        className="space-y-6"
      >
        <TextField
          name="name"
          label="Group name"
          error={problems.name}
          hint="Everyone can read this, forever. Do not use anything private."
        />
        <div className="space-y-2">
          <p className="font-semibold">Officer 1</p>
          <p className="text-sm">
            <Address address={creator} viewer={creator} />
          </p>
        </div>
        {OTHER_OFFICERS.map(({ name, label }, index) => (
          <TextField
            key={name}
            name={name}
            label={label}
            error={problems[name]}
            hint={
              index === 0
                ? "Ask each officer for the wallet address on their My address page."
                : undefined
            }
            autoCapitalize="characters"
            spellCheck={false}
            className="text-base!"
          />
        ))}
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Checking…" : "Continue"}
        </Button>
      </form>
      {action && (
        <ActionDialog action={action} onSettled={() => {}} onClose={close} />
      )}
    </Card>
  );
}
