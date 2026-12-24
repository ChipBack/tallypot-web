"use client";

import type { SubmitEvent } from "react";
import { addressProblem } from "@/lib/address";
import type { GroupPageData } from "@/lib/groups/group-page";
import { findMissingWallets, NO_WALLET } from "@/lib/groups/missing-wallets";
import { proposalState, replaceableOfficers } from "@/lib/groups/proposals";
import type { Action } from "../action-dialog";
import { Address } from "../ui/address";
import { Button } from "../ui/button";
import { FieldProblem } from "../ui/field-problem";
import { Notice } from "../ui/notice";
import { TextField } from "../ui/text-field";
import { useAction } from "../use-action";
import { proposeOfficerAction } from "./group-actions";
import { RadioChoice } from "./radio-choice";
import { useFieldProblems } from "./use-field-problems";

export function ReplaceOfficerForm({
  data: { id, group, proposals, ledgerTime },
  officer,
  onAction,
  onClose,
}: {
  data: GroupPageData;
  officer: string;
  onAction: (action: Action) => void;
  onClose: () => void;
}) {
  const { problems, setProblems, clearProblem } = useFieldProblems();
  const { pending, error, run } = useAction();
  const hasOpenRequest = proposals.some(
    (proposal) =>
      proposal.proposer === officer &&
      proposalState(proposal, group, ledgerTime) === "open",
  );

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const old = String(form.get("old") ?? "");
    const replacement = String(form.get("new")).trim();
    void run(async () => {
      const missing = await findMissingWallets([replacement]);
      const found = {
        old: old ? undefined : "Pick the officer to replace.",
        new:
          addressProblem(replacement) ??
          (group.officers.includes(replacement)
            ? "This person is already an officer."
            : undefined) ??
          (missing.has(replacement) ? NO_WALLET : undefined),
      };
      setProblems(found);
      if (found.old || found.new) return;
      onAction(proposeOfficerAction(officer, id, { old, new: replacement }));
    });
  }

  return (
    <form
      onSubmit={submit}
      onChange={clearProblem}
      noValidate
      aria-labelledby="replace-officer"
      className="space-y-5 border-t border-border pt-5"
    >
      <h3 id="replace-officer" className="text-lg font-semibold">
        Replace an officer
      </h3>
      <p className="text-pretty">
        Use this if an officer lost their wallet or should no longer have a say.
        You ask, and a different officer has to approve. The old officer then
        loses all their rights at once. If they asked for or approved a payout
        that is still waiting, that payout will fail.
      </p>
      {hasOpenRequest && (
        <Notice tone="warning">
          You already have an open request. A new one takes its place.
        </Notice>
      )}
      <fieldset
        aria-describedby={problems.old && "old-error"}
        className="space-y-3"
      >
        <legend className="font-semibold">Who to replace</legend>
        {replaceableOfficers(group, officer).map((address) => (
          <RadioChoice key={address} name="old" value={address}>
            <span className="text-sm">
              <Address address={address} viewer={officer} />
            </span>
          </RadioChoice>
        ))}
        {problems.old && (
          <FieldProblem id="old-error">{problems.old}</FieldProblem>
        )}
      </fieldset>
      <TextField
        name="new"
        label="New officer's wallet address"
        hint="A Stellar address that starts with G or C."
        error={problems.new}
        autoCapitalize="characters"
        spellCheck={false}
        className="text-base!"
      />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Checking…" : "Continue"}
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </form>
  );
}
