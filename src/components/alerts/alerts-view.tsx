"use client";

import { SignInPanel } from "../sign-in-panel";
import { Card } from "../ui/card";
import { Points } from "../ui/points";
import { useWallet } from "../wallet-provider";
import { AlertsControl } from "./alerts-control";

export function AlertsView() {
  const { wallet } = useWallet();
  const address = wallet.status === "signed-in" ? wallet.address : undefined;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Alerts</h1>
      <Card aria-label="Alerts on this device" className="space-y-5">
        <p className="text-lg text-pretty">
          Know when money you paid in is about to leave, so you have time to
          chip back.
        </p>
        <AlertsControl address={address} />
        <Points>
          <li>
            We alert you when a payout is approved, again before its wait ends,
            and when it is sent, fails or is cancelled.
          </li>
          <li>
            An alert can be late or get lost. The collection&apos;s page always
            shows what is waiting, so look there too.
          </li>
          <li>Alerts are for this device only. Signing out turns them off.</li>
        </Points>
      </Card>
      {!address && <SignInPanel />}
    </div>
  );
}
