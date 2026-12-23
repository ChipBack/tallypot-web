"use client";

import { type SubmitEvent, useRef, useState } from "react";
import { formatXlm } from "@/lib/money";
import {
  readTransfer,
  transferXlm,
  type TransferProblems,
} from "@/lib/transfers";
import { type Action, ActionDialog } from "./action-dialog";
import { TransferFields } from "./transfer-fields";
import { Amount } from "./ui/amount";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Notice } from "./ui/notice";
import { useAction } from "./use-action";

export function SendMoneyForm({
  address,
  balance,
  onSent,
}: {
  address: string;
  balance: bigint;
  onSent: () => Promise<void>;
}) {
  const form = useRef<HTMLFormElement>(null);
  const { pending, error, run } = useAction();
  const [problems, setProblems] = useState<TransferProblems>({});
  const [action, setAction] = useState<Action>();

  function review(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void run(async () => {
      const transfer = await readTransfer(fields, balance);
      if ("problems" in transfer) return setProblems(transfer.problems);
      if (transfer.address === address) {
        return setProblems({ address: "That is your own wallet." });
      }
      setProblems({});
      setAction(sendMoneyAction(address, transfer.address, transfer.amount));
    });
  }

  // Sending everything must not take the result off the screen.
  if (balance === 0n && !action) return null;

  return (
    <Card aria-labelledby="send-money">
      <form ref={form} onSubmit={review} noValidate className="space-y-5">
        <div>
          <h2 id="send-money" className="text-lg font-semibold">
            Send money
          </h2>
          <p className="text-pretty text-muted">
            Move test XLM to another wallet. We cover the network fee, so you
            can send everything you have.
          </p>
        </div>
        <TransferFields
          addressLabel="Send to"
          available={balance}
          problems={problems}
        />
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Checking…" : "Continue"}
        </Button>
      </form>
      {action && (
        <ActionDialog
          action={action}
          onSettled={(outcome) => {
            if (outcome.status === "succeeded") form.current?.reset();
            return onSent();
          }}
          onClose={() => setAction(undefined)}
        />
      )}
    </Card>
  );
}

function sendMoneyAction(from: string, to: string, amount: bigint): Action {
  return {
    title: `Send ${formatXlm(amount)} XLM?`,
    review: (
      <div className="space-y-3">
        <p>It goes to this address:</p>
        <p className="font-semibold break-all">{to}</p>
        <p className="text-muted">
          Check the whole address. Money sent to the wrong one cannot be
          returned.
        </p>
      </div>
    ),
    confirm: `Send ${formatXlm(amount)} XLM`,
    call: transferXlm(from, to, amount),
    done: () => ({
      tone: "success",
      message: (
        <>
          <Amount stroops={amount} /> was sent.
        </>
      ),
    }),
  };
}
