"use client";

import Link from "next/link";
import { useCallback } from "react";
import { getBalance } from "@/lib/stellar";
import { addTestMoney } from "@/lib/wallet/wallet";
import { OpenByNumberForm } from "../open-by-number-form";
import { useAction } from "../use-action";
import { useHiddenAmounts } from "../use-hidden-amounts";
import { useLoad } from "../use-load";
import { Balance } from "./balance";
import { LatestMoney } from "./latest-money";
import { QuickActions } from "./quick-actions";
import { SafetyCard } from "./safety-card";

export function WalletView({ address }: { address: string }) {
  const balance = useLoad(useCallback(() => getBalance(address), [address]));
  const funding = useAction();
  const { hidden, toggle } = useHiddenAmounts();

  async function getTestMoney() {
    try {
      await addTestMoney();
    } finally {
      await balance.reload();
    }
  }

  return (
    <div data-wide className="space-y-8">
      <h1 className="sr-only">My wallet</h1>
      <Balance
        stroops={balance.data}
        error={balance.error ?? funding.error}
        hidden={hidden}
        onToggle={toggle}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          <QuickActions
            address={address}
            funding={funding.pending}
            onGetTestMoney={() => funding.run(getTestMoney)}
          />
          <SafetyCard />
        </div>
        <div className="space-y-6">
          <LatestMoney address={address} hidden={hidden} />
          <OpenByNumberForm kind="collection" />
          <p className="px-1 text-center text-sm text-pretty text-muted">
            Not in a group yet? Send{" "}
            <Link href="/address" className="link">
              your address
            </Link>{" "}
            to an officer so they can add you.
          </p>
        </div>
      </div>
    </div>
  );
}
