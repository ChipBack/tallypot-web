"use client";

import Link from "next/link";
import { useAlerts } from "../alerts/alerts-provider";
import { Icon } from "../ui/icon";
import { IconTile } from "../ui/icon-tile";

const LOOK = "glass-lit flex items-center gap-4 rounded-card p-5 min-h-28";

/**
 * What makes ChipBack safe, in one line. Until alerts are on, it is that they
 * tell people about a payout while there is still time.
 */
export function SafetyCard() {
  const { status } = useAlerts();

  if (status?.state === "on") {
    return (
      <section aria-label="Your protection" className={LOOK}>
        <IconTile icon="return" tone="brand" />
        <div>
          <p className="font-medium">Not happy with a payout? Chip back</p>
          <p className="text-sm text-pretty text-muted">
            Every payout waits first. We alert this device, so you can take your
            share back.
          </p>
        </div>
      </section>
    );
  }
  return (
    <Link
      href="/alerts"
      className={`${LOOK} transition hover:brightness-125`}
    >
      <IconTile icon="bell" tone="brand" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">Know before money leaves</span>
        <span className="block text-sm text-pretty text-muted">
          Get an alert when a payout is approved, in time to chip back.
        </span>
      </span>
      <Icon name="next" className="size-5 text-muted" />
    </Link>
  );
}
