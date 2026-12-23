"use client";

import { SignInPanel } from "./sign-in-panel";
import { useWallet } from "./wallet-provider";
import { WalletView } from "./wallet-view";

export function Home() {
  const { wallet } = useWallet();

  if (wallet.status === "signed-in") {
    return <WalletView key={wallet.address} address={wallet.address} />;
  }
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          Collect money together
        </h1>
        <p className="text-lg text-pretty text-muted">
          Everyone chips in toward a target. If the target is missed, everyone
          can get their money back.
        </p>
      </div>
      <SignInPanel />
    </div>
  );
}
