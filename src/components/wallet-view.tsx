"use client";

import Link from "next/link";
import { useCallback } from "react";
import { getBalance } from "@/lib/stellar";
import { addTestMoney } from "@/lib/wallet/wallet";
import { OpenByNumberForm } from "./open-by-number-form";
import { Amount } from "./ui/amount";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Notice } from "./ui/notice";
import { useAction } from "./use-action";
import { useLoad } from "./use-load";

export function WalletView({ address }: { address: string }) {
  const balance = useLoad(useCallback(() => getBalance(address), [address]));
  const funding = useAction();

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
          variant={balance.data ? "secondary" : "primary"}
          className="w-full"
          disabled={funding.pending}
          onClick={() => funding.run(getTestMoney)}
        >
          {funding.pending ? "Getting test money…" : "Get test money"}
        </Button>
        {funding.error && <Notice tone="error">{funding.error}</Notice>}
      </Card>

      <OpenByNumberForm kind="collection" />

      <p className="text-pretty text-muted">
        Not in a group yet? Send{" "}
        <Link href="/address" className="font-semibold text-primary underline">
          your address
        </Link>{" "}
        to an officer so they can add you.
      </p>
    </div>
  );
}
