"use client";

import { type SubmitEvent, useState } from "react";
import { BadCodeError, joinGroup } from "@/lib/names/backend";
import { nameProblem, tidyName } from "@/lib/names/name";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { CopyAddress } from "../ui/copy-address";
import { Notice } from "../ui/notice";
import { TextField } from "../ui/text-field";
import { useAction } from "../use-action";
import { useNames } from "./names-provider";
import { PersonName } from "./person-name";

/** Lets somebody with the invite link save a name for their wallet, once. */
export function YourName({
  groupId,
  code,
  address,
  belongs,
}: {
  groupId: number;
  code: string;
  address: string;
  /** Whether they are an officer or a member already. */
  belongs: boolean;
}) {
  const { names } = useNames();
  const [saved, setSaved] = useState<{ typed: string; kept: string }>();
  const name = names?.get(address) ?? saved?.kept;
  // Members only need this once, so there is no card to flash up before we know.
  if (belongs && !saved && (!names || name)) return null;

  return (
    <Card aria-labelledby="your-name" className="space-y-4">
      <h2 id="your-name" className="text-lg font-medium">
        {name ? "Your name is saved" : "Type your name"}
      </h2>
      {name ? (
        <>
          <p className="text-pretty">
            This group sees you as <PersonName>{name}</PersonName>
          </p>
          {saved && saved.kept !== saved.typed && (
            <Notice tone="info">
              This address already had a name, so we kept that one. If it is
              wrong, ask an officer to remove it.
            </Notice>
          )}
          {!belongs && (
            <>
              <p className="text-pretty">
                <strong>An officer still has to add you.</strong> After that you
                can pay into the group&apos;s collections. They may ask you for
                your address, to check that it is you.
              </p>
              <CopyAddress address={address} />
            </>
          )}
        </>
      ) : (
        <>
          <p className="text-pretty">
            {belongs
              ? "The others then see it next to your address."
              : "An officer then sees that you want to join, and can add you."}
          </p>
          <NameForm
            groupId={groupId}
            code={code}
            address={address}
            onSaved={(typed, kept) => setSaved({ typed, kept })}
          />
        </>
      )}
    </Card>
  );
}

function NameForm({
  groupId,
  code,
  address,
  onSaved,
}: {
  groupId: number;
  code: string;
  address: string;
  onSaved: (typed: string, kept: string) => void;
}) {
  const { reload } = useNames();
  const { pending, error, run } = useAction();
  const [problem, setProblem] = useState<string>();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = tidyName(String(new FormData(event.currentTarget).get("name")));
    const found = nameProblem(name);
    setProblem(found);
    if (found) return;
    void run(async () => {
      try {
        onSaved(name, await joinGroup(groupId, code, address, name));
      } catch (cause) {
        // This also forgets the code, and the page says why.
        if (cause instanceof BadCodeError) await reload();
        throw cause;
      }
      void reload();
    });
  }

  return (
    <form
      onSubmit={submit}
      onChange={() => setProblem(undefined)}
      noValidate
      className="space-y-4"
    >
      <TextField
        name="name"
        label="Your name"
        error={problem}
        hint="Everybody with the invite link can see it, so do not type anything private. ChipBack saves it, not the Stellar network."
      />
      {pending && (
        <Notice tone="info">Saving. This can take up to a minute.</Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Please wait…" : "Save my name"}
      </Button>
    </form>
  );
}
