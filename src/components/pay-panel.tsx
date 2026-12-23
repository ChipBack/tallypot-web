"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { config } from "@/lib/config";
import {
  checkPayment,
  pay,
  type PaymentStage,
} from "@/lib/payments/payment";
import type { PaymentOutcome } from "@/lib/payments/settlement";
import { Amount } from "./ui/amount";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { CopyAddress } from "./ui/copy-address";
import { Notice } from "./ui/notice";
import { useAction } from "./use-action";
import { useLoad } from "./use-load";

const STAGE_TEXT: Record<PaymentStage, string> = {
  connecting:
    "Connecting to the payment service. This can take up to a minute.",
  confirming: "Confirm the payment with your fingerprint, face or screen lock.",
  sending: "Sending your payment…",
  checking:
    "Checking that your payment arrived. This is usually quick but can take up to 6 minutes. You cannot be charged twice.",
};

export function PayPanel({
  address,
  collectionId,
  amount,
  onPaid,
}: {
  address: string;
  collectionId: number;
  amount: bigint;
  onPaid: () => Promise<void>;
}) {
  const check = useLoad(
    useCallback(
      () => checkPayment(address, collectionId),
      [address, collectionId],
    ),
  );
  const payment = useAction();
  const [stage, setStage] = useState<PaymentStage>();
  const [outcome, setOutcome] = useState<PaymentOutcome>();
  const leaving = useRef<AbortController>(undefined);

  useEffect(() => {
    const controller = new AbortController();
    leaving.current = controller;
    return () => controller.abort();
  }, []);

  async function payNow() {
    const signal = leaving.current?.signal;
    if (!signal) return;
    setOutcome(undefined);
    try {
      const result = await pay(address, collectionId, setStage, signal);
      setOutcome(result);
      if (result.status === "paid") await onPaid();
    } finally {
      setStage(undefined);
    }
  }

  if (outcome?.status === "paid" || check.data?.status === "paid") {
    return (
      <Card aria-label="Your payment" className="space-y-4">
        <Notice tone="success">
          <p className="text-lg font-semibold">
            <span aria-hidden="true">✓ </span>You have paid{" "}
            <Amount stroops={amount} />
          </p>
          {outcome && <p>We covered the network fee.</p>}
        </Notice>
        {outcome?.hash && <ExplorerLink hash={outcome.hash} />}
      </Card>
    );
  }

  if (!check.data) {
    return check.error ? (
      <Card aria-label="Your payment" className="space-y-4">
        <Notice tone="error">{check.error}</Notice>
        <Button variant="secondary" onClick={check.reload}>
          Try again
        </Button>
      </Card>
    ) : (
      <Notice tone="info">Checking whether you can pay…</Notice>
    );
  }

  if (check.data.status === "refused") {
    return (
      <Card aria-label="Your payment" className="space-y-4">
        <Notice tone="warning">{check.data.reason}</Notice>
        <Button variant="secondary" onClick={check.reload}>
          Check again
        </Button>
        <CopyAddress address={address} />
      </Card>
    );
  }

  return (
    <Card aria-label="Your payment" className="space-y-4">
      <Button
        className="w-full text-lg"
        disabled={payment.pending}
        onClick={() => payment.run(payNow)}
      >
        {payment.pending ? (
          "Paying…"
        ) : (
          <>
            Pay <Amount stroops={amount} />
          </>
        )}
      </Button>
      <p className="text-center text-sm text-muted">
        No network fee. We cover it.
      </p>
      {stage && <Notice tone="info">{STAGE_TEXT[stage]}</Notice>}
      {payment.error && <Notice tone="error">{payment.error}</Notice>}
      {outcome?.status === "failed" && (
        <>
          <Notice tone="error">
            The payment did not go through and no money left your wallet. You can
            try again.
          </Notice>
          {outcome.hash && <ExplorerLink hash={outcome.hash} />}
        </>
      )}
    </Card>
  );
}

function ExplorerLink({ hash }: { hash: string }) {
  return (
    <a
      href={`${config.explorerUrl}/tx/${hash}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
    >
      View the receipt on Stellar Expert (opens a new tab)
    </a>
  );
}
