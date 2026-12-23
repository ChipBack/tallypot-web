"use client";

import { useCallback } from "react";
import { getBalance } from "@/lib/stellar";
import { addTestMoney } from "@/lib/wallet/wallet";
import { OpenCollectionForm } from "./open-collection-form";
import { SendMoneyForm } from "./send-money-form";
import { Amount } from "./ui/amount";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { CopyAddress } from "./ui/copy-address";
import { Notice } from "./ui/notice";
import { useAction } from "./use-action";
import { useLoad } from "./use-load";
import { useWallet } from "./wallet-provider";

export function WalletView({ address }: { address: string }) {
  const { signOut } = useWallet();
  const balance = useLoad(useCallback(() => getBalance(address), [address]));
  const funding = useAction();
  const leaving = useAction();

  async function getTestMoney() {
    try {
      await addTestMoney();
    } finally {
      await balance.reload();
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">My wallet</h1>

      <Card aria-labelledby="balance" className="space-y-5">
        <div aria-live="polite">
          <h2 id="balance" className="text-muted">
            Balance
          </h2>
          <p className="text-4xl font-bold tracking-tight sm:text-5xl">
            {balance.data === undefined ? (
              <span className="text-muted">…</span>
            ) : (
              <Amount stroops={balance.data} />
            )}
          </p>
        </div>
        {balance.error && <Notice tone="error">{balance.error}</Notice>}
        <Button
          className="w-full"
          disabled={funding.pending}
          onClick={() => funding.run(getTestMoney)}
        >
          {funding.pending ? "Getting test money…" : "Get test money"}
        </Button>
        {funding.error && <Notice tone="error">{funding.error}</Notice>}
      </Card>

      <OpenCollectionForm />

      {balance.data !== undefined && (
        <SendMoneyForm
          address={address}
          balance={balance.data}
          onSent={balance.reload}
        />
      )}

      <Card aria-labelledby="address" className="space-y-3">
        <h2 id="address" className="text-lg font-semibold">
          Wallet address
        </h2>
        <p className="text-muted">
          Send this to an officer so they can add you to a group.
        </p>
        <CopyAddress address={address} />
      </Card>

      <div className="space-y-3">
        <Button
          variant="secondary"
          className="w-full"
          disabled={leaving.pending}
          onClick={() => leaving.run(signOut)}
        >
          Sign out
        </Button>
        {leaving.error && <Notice tone="error">{leaving.error}</Notice>}
      </div>
    </div>
  );
}
