"use client";

import { SignInPanel } from "../sign-in-panel";
import { ChipRing } from "../ui/chip-ring";
import { useWallet } from "../wallet-provider";
import { WalletView } from "./wallet-view";

export function Home() {
  const { wallet } = useWallet();

  if (wallet.status === "signed-in") {
    return <WalletView key={wallet.address} address={wallet.address} />;
  }
  return (
    <div
      data-wide
      className="grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-16 lg:pt-10"
    >
      <div className="flex flex-col items-center gap-6 text-center lg:items-start lg:text-left">
        <ChipRing
          parts={5}
          filled={4}
          left={1}
          className="lit w-36 rounded-full lg:w-52"
        />
        <div className="space-y-3">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Collect money together
          </h1>
          <p className="text-lg text-pretty text-muted">
            Everyone chips in toward a target. If the target is missed, everyone
            can get their money back.
          </p>
        </div>
      </div>
      <SignInPanel />
    </div>
  );
}
