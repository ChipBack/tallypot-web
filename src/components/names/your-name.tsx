"use client";

import { type SubmitEvent, useEffect, useState } from "react";
import { BadCodeError } from "@/lib/names/backend";
import { nameProblem, tidyName } from "@/lib/names/name";
import { getInvite } from "@/lib/names/officer";
import { saveName } from "@/lib/names/save";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { CopyAddress } from "../ui/copy-address";
import { Notice } from "../ui/notice";
import { TextField } from "../ui/text-field";
import { useAction } from "../use-action";
import { useNames } from "./names-provider";
import { PasskeyNotice } from "./passkey-button";
import { PersonName } from "./person-name";

/** Lets somebody save a name for their wallet, once. */
export function YourName({
  groupId,
  code,
  address,
  belongs,
}: {
  groupId: number;
  /** Without one, their passkey gets it. That only works for those who belong. */
  code: string | undefined;
  address: string;
  /** Whether they are an officer or a member already. */
  belongs: boolean;
}) {
  const { names, reload } = useNames();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<{ typed: string; kept: string }>();
  const name = names?.get(address) ?? saved?.kept;
  useEffect(() => {
    if (saved) void reload();
  }, [saved, reload]);

  // Members only need this once, so there is no card to flash up before we know. Once
  // they save, it stays: their passkey can get the code before the name is saved.
  if (belongs && code && !saving && !saved && (!names || name)) return null;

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
              ? "The others then see it next to your address, and you see their names."
              : "An officer then sees that you want to join, and can add you."}
          </p>
          <NameForm
            groupId={groupId}
            code={code}
            address={address}
            onSaving={() => setSaving(true)}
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
  onSaving,
  onSaved,
}: {
  groupId: number;
  code: string | undefined;
  address: string;
  onSaving: () => void;
  onSaved: (typed: string, kept: string) => void;
}) {
  const { reload, changeCode } = useNames();
  const { pending, error, run } = useAction();
  const [problem, setProblem] = useState<string>();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = tidyName(
      String(new FormData(event.currentTarget).get("name")),
    );
    const found = nameProblem(name);
    setProblem(found);
    if (found) return;
    onSaving();
    void run(async () => {
      try {
        onSaved(
          name,
          await saveName({ groupId, code, address, name, onCode: changeCode }),
        );
      } catch (cause) {
        // This also forgets the code, and the page says why.
        if (code && cause instanceof BadCodeError) await reload();
        throw cause;
      }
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
        hint="Everybody in the group or with the invite link can see it, so do not type anything private. ChipBack saves it, not the Stellar network."
      />
      {!code && (
        <p className="text-sm text-pretty text-muted">
          We ask for your passkey to check that you are in this group. No money
          moves.
        </p>
      )}
      {pending &&
        (code ? (
          <Notice tone="info">Saving. This can take up to a minute.</Notice>
        ) : (
          <PasskeyNotice />
        ))}
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Please wait…" : "Save my name"}
      </Button>
      {!code && (
        <div className="space-y-2">
          <p className="text-sm text-muted">Did you save a name before?</p>
          <Button
            variant="secondary"
            className="w-full"
            disabled={pending}
            onClick={() =>
              run(async () => changeCode(await getInvite(groupId, address)))
            }
          >
            Just show names
          </Button>
        </div>
      )}
    </form>
  );
}
