"use client";

import { type SubmitEvent, useId, useState } from "react";
import { getShortestWait, type GroupPageData } from "@/lib/groups/group-page";
import {
  deadlineChoices,
  DEMO_WAIT,
  readNewCollection,
  targetWarning,
  waitChoices,
} from "@/lib/groups/new-collection";
import { estimateLedgerTime } from "@/lib/ledger-clock";
import { parseXlm } from "@/lib/money";
import { rpcServer } from "@/lib/stellar";
import { formatDuration } from "@/lib/time";
import type { Action } from "../action-dialog";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { TextField } from "../ui/text-field";
import { useAction } from "../use-action";
import { useLoad } from "../use-load";
import { openCollectionAction } from "./group-actions";
import { Choice } from "../ui/choice";
import { useFieldProblems } from "./use-field-problems";

export function NewCollectionForm({
  data: { id, group },
  officer,
  onAction,
  onClose,
}: {
  data: GroupPageData;
  officer: string;
  onAction: (action: Action) => void;
  onClose: () => void;
}) {
  const { pending, error, run } = useAction();
  const shortestWait = useLoad(getShortestWait);
  const [deadlines] = useState(() => deadlineChoices(estimateLedgerTime()));
  const { problems, setProblems, clearProblem } = useFieldProblems();
  const [warning, setWarning] = useState<string>();

  /** Warns while people type, so they see it before they fill in the rest. */
  function checkTarget(form: FormData) {
    const amount = parseXlm(String(form.get("amount")));
    const target = parseXlm(String(form.get("target")));
    setWarning(
      amount && target && target >= amount
        ? targetWarning(amount, target, group.member_count)
        : undefined,
    );
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = readNewCollection(
      new FormData(event.currentTarget),
      estimateLedgerTime(),
    );
    setProblems("problems" in result ? result.problems : {});
    if ("problems" in result) return;
    void run(async () => {
      const { sequence } = await rpcServer.getLatestLedger();
      onAction(
        openCollectionAction(officer, id, group, result.collection, sequence),
      );
    });
  }

  return (
    <form
      onSubmit={submit}
      onChange={(event) => {
        clearProblem(event);
        checkTarget(new FormData(event.currentTarget));
      }}
      noValidate
      aria-labelledby="new-collection"
      className="space-y-5 border-t border-border pt-5"
    >
      <h3 id="new-collection" className="text-lg font-semibold">
        Start a new collection
      </h3>
      <TextField
        name="title"
        label="What the money is for"
        error={problems.title}
        hint="Everyone can read this, forever. Do not use anything private."
      />
      <TextField
        name="amount"
        label="Each member pays, in XLM"
        inputMode="decimal"
        error={problems.amount}
      />
      <TextField
        name="target"
        label="Target, in XLM"
        inputMode="decimal"
        error={problems.target}
        hint="Officers can only spend the money once this much is in. Otherwise everyone can get theirs back."
      />
      {warning && <Notice tone="warning">{warning}</Notice>}
      <TextField
        name="deadline"
        type="datetime-local"
        label="Deadline"
        min={deadlines.min}
        max={deadlines.max}
        defaultValue={deadlines.initial}
        error={problems.deadline}
        hint={`Up to 90 days from now, in your time zone (${timeZone()}).`}
      />
      {shortestWait.data !== undefined && (
        <WaitField shortest={shortestWait.data} />
      )}
      {shortestWait.error && (
        <Notice tone="error">{shortestWait.error}</Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      <div className="grid gap-3 sm:grid-cols-2">
        {shortestWait.error ? (
          <Button onClick={shortestWait.reload}>Try again</Button>
        ) : (
          <Button
            type="submit"
            disabled={pending || shortestWait.data === undefined}
          >
            {pending ? "Checking…" : "Continue"}
          </Button>
        )}
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </form>
  );
}

function WaitField({ shortest }: { shortest: number }) {
  const hint = useId();
  const { choices, initial } = waitChoices(shortest);

  return (
    <fieldset aria-describedby={hint} className="min-w-0 space-y-3">
      <legend className="font-semibold">How long payouts must wait</legend>
      <p id={hint} className="text-sm text-pretty text-muted">
        After two officers approve a payout, the money stays put for this long.
        It is the members&apos; chance to see what is happening and take their
        share back. You cannot change it later.
      </p>
      {choices.map((seconds) => (
        <Choice
          type="radio"
          key={seconds}
          name="notice"
          value={seconds}
          defaultChecked={seconds === initial}
        >
          {seconds === DEMO_WAIT ? (
            <>
              60 seconds, for demos only
              <span className="block text-sm">
                Too short for anyone to react. Never use it for real money.
              </span>
            </>
          ) : (
            formatDuration(seconds)
          )}
        </Choice>
      ))}
    </fieldset>
  );
}

function timeZone(): string {
  return Intl.DateTimeFormat()
    .resolvedOptions()
    .timeZone.replaceAll("_", " ");
}
