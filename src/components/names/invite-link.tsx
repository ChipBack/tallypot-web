"use client";

import { useState } from "react";
import { getInvite, replaceInvite } from "@/lib/names/officer";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { useNames } from "./names-provider";
import { PasskeyButton } from "./passkey-button";

interface LinkProps {
  groupId: number;
  officer: string;
}

/** For officers, until this device has the group's code. */
export function GetInviteLink({ groupId, officer }: LinkProps) {
  const { changeCode } = useNames();

  return (
    <div className="space-y-3">
      <PasskeyButton
        onPress={async () => changeCode(await getInvite(groupId, officer))}
      >
        Make an invite link
      </PasskeyButton>
      <p className="text-sm text-pretty text-muted">
        With it, people type their name and you can add them without copying
        addresses. We ask for your passkey to check that you are an officer. No
        money moves.
      </p>
    </div>
  );
}

/** For officers, when a link has reached the wrong people. */
export function ReplaceInviteLink({ groupId, officer }: LinkProps) {
  const { changeCode } = useNames();
  const [step, setStep] = useState<"closed" | "asking" | "done">("closed");

  if (step !== "asking") {
    return (
      <div className="space-y-4">
        {step === "done" && (
          <Notice tone="success">
            This is the new link. The old ones have stopped working.
          </Notice>
        )}
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => setStep("asking")}
        >
          Replace the link
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-4 border-t border-border pt-5">
      <h3 className="text-lg font-semibold">Replace the link?</h3>
      <p className="text-pretty">
        Use this if the link reached someone who should not have it. Every old
        link stops working, so send the new one to your group. Members see no
        names until they open it or confirm with their passkey here. The names
        that people saved stay.
      </p>
      <PasskeyButton
        onPress={async () => {
          changeCode(await replaceInvite(groupId, officer));
          setStep("done");
        }}
      >
        Replace it now
      </PasskeyButton>
      <Button
        variant="secondary"
        className="w-full"
        onClick={() => setStep("closed")}
      >
        Keep this link
      </Button>
    </div>
  );
}
