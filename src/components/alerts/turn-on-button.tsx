"use client";

import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { useAction } from "../use-action";
import { useAlerts } from "./alerts-provider";

export function TurnOnButton({
  address,
  label = "Turn on alerts",
}: {
  address: string;
  label?: string;
}) {
  const { turnOn } = useAlerts();
  const { pending, error, run } = useAction();

  return (
    <div className="space-y-3">
      <Button
        className="w-full"
        disabled={pending}
        onClick={() => run(() => turnOn(address))}
      >
        {pending ? "Turning on alerts…" : label}
      </Button>
      {pending && (
        <Notice tone="info">
          If your device asks, allow notifications. This can take up to a
          minute.
        </Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
