"use client";

import { useState } from "react";
import { removeName } from "@/lib/names/officer";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { useNames } from "./names-provider";
import { PasskeyButton } from "./passkey-button";
import { PeopleChoice } from "./people-choice";

export function RemoveNameForm({
  groupId,
  officer,
  onClose,
}: {
  groupId: number;
  officer: string;
  onClose: () => void;
}) {
  const { names, reload } = useNames();
  const [chosen, setChosen] = useState<string>();
  const [removed, setRemoved] = useState(false);
  const addresses = [...(names?.keys() ?? [])];
  const address = addresses.find((other) => other === chosen);

  return (
    <div className="space-y-5 border-y border-border py-5">
      <h3 className="text-lg font-semibold">Remove a name</h3>
      <p className="text-pretty">
        Use this for a name that is wrong or rude. It does not remove a member
        or touch any money. The person can type a new name, so if they should
        not have the link, replace it too.
      </p>
      {addresses.length > 0 && (
        <PeopleChoice
          type="radio"
          legend="Whose name to remove"
          hint="We ask for your passkey to check that you are an officer."
          addresses={addresses}
          chosen={address ? [address] : []}
          viewer={officer}
          onChoose={(next) => {
            setChosen(next);
            setRemoved(false);
          }}
        />
      )}
      {removed && <Notice tone="success">The name is gone.</Notice>}
      <PasskeyButton
        disabled={!address}
        onPress={async () => {
          if (!address) return;
          await removeName(groupId, officer, address);
          await reload();
          setRemoved(true);
        }}
      >
        Remove this name
      </PasskeyButton>
      <Button variant="secondary" className="w-full" onClick={onClose}>
        Close
      </Button>
    </div>
  );
}
