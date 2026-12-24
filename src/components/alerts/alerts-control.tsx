"use client";

import { shortAddress } from "@/lib/address";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { useAction } from "../use-action";
import { useAlerts } from "./alerts-provider";
import { HomeScreenSteps } from "./home-screen-steps";
import { TurnOnButton } from "./turn-on-button";

/** Says whether alerts work on this device, and turns them on or off. */
export function AlertsControl({ address }: { address: string | undefined }) {
  const { status } = useAlerts();
  if (!status) return <Notice tone="info">Checking this device…</Notice>;

  switch (status.state) {
    case "unsupported":
      return (
        <Notice tone="warning">
          This browser cannot show alerts. Recent versions of Chrome, Edge,
          Firefox and Safari can, but not in a private window or inside another
          app. Your wallet may only open in this browser, so if you stay here,
          check your collections often.
        </Notice>
      );
    case "needs-home-screen":
      return <HomeScreenSteps hasWallet={address !== undefined} />;
    case "needs-update":
      return (
        <Notice tone="warning">
          This iPhone or iPad is too old for alerts. Update it to iOS 16.4 or
          later in Settings, under General.
        </Notice>
      );
    case "blocked":
      return (
        <Notice tone="warning">
          <p className="font-semibold">
            Notifications from ChipBack are blocked on this device.
          </p>
          <p>
            Allow them in the settings for this site or app, then come back
            here. In most browsers, those open from the icon beside the
            address. On an iPhone, open Settings, then Notifications, then
            ChipBack.
          </p>
        </Notice>
      );
    case "on":
      return (
        <>
          <Notice tone="success">
            <p className="font-semibold">
              <span aria-hidden="true">✓ </span>Alerts are on for this device
            </p>
          </Notice>
          <TurnOffButton />
        </>
      );
    case "other-wallet":
      return (
        <>
          <Notice tone="warning">
            This device gets alerts for wallet {shortAddress(status.address)},
            which is not open now.
          </Notice>
          {address && (
            <TurnOnButton
              address={address}
              label="Alert me for this wallet instead"
            />
          )}
          <TurnOffButton />
        </>
      );
    case "stopped":
      return (
        <>
          <Notice tone="warning">
            Alerts stopped working on this device. Turn them on again.
          </Notice>
          {address && <TurnOnButton address={address} />}
        </>
      );
    case "off":
      return address ? (
        <TurnOnButton address={address} />
      ) : (
        <p className="font-semibold">Sign in to turn on alerts.</p>
      );
  }
}

function TurnOffButton() {
  const { turnOff } = useAlerts();
  const { pending, error, run } = useAction();

  return (
    <div className="space-y-3">
      <Button
        variant="secondary"
        className="w-full"
        disabled={pending}
        onClick={() => run(turnOff)}
      >
        {pending ? "Turning off alerts…" : "Turn off alerts"}
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
