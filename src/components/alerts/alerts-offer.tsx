"use client";

import Link from "next/link";
import { ButtonLink } from "../ui/button";
import { useAlerts } from "./alerts-provider";
import { TurnOnButton } from "./turn-on-button";

/** For someone who paid in: a payout is what they need to hear about in time. */
export function AlertsOffer({ address }: { address: string }) {
  const { status } = useAlerts();
  if (!status) return null;

  if (status.state === "on") {
    return (
      <p className="text-pretty text-muted">
        We will alert this device when a payout is approved.{" "}
        <Link href="/alerts" className="font-semibold text-primary underline">
          Change alerts
        </Link>
      </p>
    );
  }
  return (
    <div className="space-y-4">
      <p className="text-pretty">
        <strong>Know before the money leaves.</strong>{" "}
        {status.state === "unsupported"
          ? "This browser cannot show alerts, so check this page often for payouts."
          : "Get an alert on this device when a payout is approved, so you have time to chip back."}
      </p>
      {status.state === "off" || status.state === "stopped" ? (
        <TurnOnButton address={address} />
      ) : (
        status.state !== "unsupported" && (
          <ButtonLink href="/alerts" variant="secondary">
            See how to get alerts
          </ButtonLink>
        )
      )}
    </div>
  );
}
