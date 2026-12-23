"use client";

import { type SubmitEvent, useState } from "react";
import type { CollectionDetails } from "@/lib/collections";
import { noteProblem } from "@/lib/payouts/rules";
import { readTransfer, type TransferProblems } from "@/lib/transfers";
import type { Action } from "../action-dialog";
import { TransferFields } from "../transfer-fields";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { TextField } from "../ui/text-field";
import { useAction } from "../use-action";
import { requestPayoutAction } from "./payout-actions";

export function RequestPayoutForm({
  collection,
  officer,
  onAction,
  onClose,
}: {
  collection: CollectionDetails;
  officer: string;
  onAction: (action: Action) => void;
  onClose: () => void;
}) {
  const { pending, error, run } = useAction();
  const [problems, setProblems] = useState<
    TransferProblems & { note?: string }
  >({});

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(async () => {
      const note = String(form.get("note")).trim();
      const transfer = await readTransfer(form, collection.balance);
      const found = {
        ...("problems" in transfer && transfer.problems),
        note: noteProblem(note),
      };
      setProblems(found);
      if ("problems" in transfer || found.note) return;
      const { address: payee, amount } = transfer;
      onAction(
        requestPayoutAction(collection, officer, { payee, amount, note }),
      );
      onClose();
    });
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby="ask-payout"
      className="space-y-5 border-t border-border pt-5"
    >
      <h3 id="ask-payout" className="text-lg font-semibold">
        Ask for a payout
      </h3>
      <TransferFields
        addressLabel="Who gets the money"
        available={collection.balance}
        problems={problems}
      />
      <TextField
        name="note"
        label="What it is for"
        error={problems.note}
        hint="Everyone can read this, forever. Do not write names, phone numbers or anything private."
      />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Checking…" : "Continue"}
        </Button>
        <Button variant="secondary" disabled={pending} onClick={onClose}>
          Close
        </Button>
      </div>
    </form>
  );
}
