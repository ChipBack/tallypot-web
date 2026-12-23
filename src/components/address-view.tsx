"use client";

import { SignedInPage } from "./signed-in-page";
import { Card } from "./ui/card";
import { CopyAddress } from "./ui/copy-address";

export function AddressView() {
  return (
    <SignedInPage title="My address">
      {(address) => (
        <Card aria-label="Wallet address" className="space-y-3">
          <p>
            Send this to an officer so they can add you to a group. Anyone who
            has it can see this wallet&apos;s payments, but cannot spend from
            it.
          </p>
          <CopyAddress address={address} />
        </Card>
      )}
    </SignedInPage>
  );
}
