"use client";

import { useCallback } from "react";
import { getBalance } from "@/lib/stellar";
import { SendMoneyForm } from "./send-money-form";
import { SignedInPage } from "./signed-in-page";
import { Button } from "./ui/button";
import { Loading } from "./ui/loading";
import { Notice } from "./ui/notice";
import { useLoad } from "./use-load";

export function SendMoneyView() {
  return (
    <SignedInPage title="Send money">
      {(address) => <SendMoney key={address} address={address} />}
    </SignedInPage>
  );
}

function SendMoney({ address }: { address: string }) {
  const { data, error, reload } = useLoad(
    useCallback(() => getBalance(address), [address]),
  );

  if (data !== undefined) {
    return <SendMoneyForm address={address} balance={data} onSent={reload} />;
  }
  return error ? (
    <>
      <Notice tone="error">{error}</Notice>
      <Button variant="secondary" onClick={reload}>
        Try again
      </Button>
    </>
  ) : (
    <Loading>Loading your balance…</Loading>
  );
}
