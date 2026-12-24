"use client";

import Link from "next/link";
import { shortAddress } from "@/lib/address";
import type { AlertsStatus } from "@/lib/alerts/status";
import { useAlerts } from "./alerts/alerts-provider";
import { SignedInPage } from "./signed-in-page";
import { Card } from "./ui/card";
import { Icon, type IconName } from "./ui/icon";
import { IconTile } from "./ui/icon-tile";
import { Notice } from "./ui/notice";
import { useAction } from "./use-action";
import { useWallet } from "./wallet-provider";

const ROW =
  "-mx-2 flex min-h-16 w-[calc(100%+1rem)] cursor-pointer items-center gap-4 rounded-control px-2 py-2 text-left transition-colors hover:bg-raised/60 disabled:cursor-not-allowed disabled:opacity-60";

const ALERTS: Record<AlertsStatus["state"], string> = {
  on: "On for this device",
  off: "Off. Hear about payouts in time to chip back",
  stopped: "Stopped working. Turn them on again",
  blocked: "Blocked on this device",
  "other-wallet": "On for another wallet",
  unsupported: "This browser cannot show them",
  "needs-home-screen": "Need ChipBack on your Home Screen",
  "needs-update": "Need a newer iOS",
};

/** Everything the owner of the open wallet can do that has no tab of its own. */
export function MenuView() {
  return (
    <SignedInPage title="Menu">
      {(address) => <Menu address={address} />}
    </SignedInPage>
  );
}

function Menu({ address }: { address: string }) {
  const { status } = useAlerts();

  return (
    <>
      <Card aria-label="Your wallet" className="py-3! sm:py-4!">
        <ul>
          <MenuLink
            href="/send"
            icon="up"
            label="Send money"
            detail="To any Stellar address"
          />
          <MenuLink
            href="/address"
            icon="person"
            label="My address"
            detail={shortAddress(address)}
          />
          <MenuLink
            href="/alerts"
            icon="bell"
            label="Alerts"
            detail={status ? ALERTS[status.state] : "Checking this device…"}
          />
        </ul>
      </Card>
      <SignOut />
    </>
  );
}

function MenuLink({
  href,
  icon,
  label,
  detail,
}: {
  href: string;
  icon: IconName;
  label: string;
  detail: string;
}) {
  return (
    <li>
      <Link href={href} className={ROW}>
        <IconTile icon={icon} tone="brand" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{label}</span>
          <span className="block text-sm text-pretty text-muted">{detail}</span>
        </span>
        <Icon name="next" className="size-5 text-muted" />
      </Link>
    </li>
  );
}

function SignOut() {
  const { signOut } = useWallet();
  const alerts = useAlerts();
  const { pending, error, run } = useAction();

  async function leave() {
    // First, so that nobody signs out while their alerts still come here.
    await alerts.turnOff();
    await signOut();
  }

  return (
    <Card aria-label="Sign out" className="space-y-3 py-3! sm:py-4!">
      <button
        type="button"
        disabled={pending}
        aria-describedby={alerts.receiving ? "sign-out-alerts" : undefined}
        onClick={() => run(leave)}
        className={ROW}
      >
        <IconTile icon="leave" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Sign out</span>
          {alerts.receiving && (
            <span
              id="sign-out-alerts"
              className="block text-sm text-pretty text-muted"
            >
              This also turns off alerts on this device.
            </span>
          )}
        </span>
      </button>
      {error && <Notice tone="error">{error}</Notice>}
    </Card>
  );
}
