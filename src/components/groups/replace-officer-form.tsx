"use client";

import { useId, useState } from "react";
import { shortAddress } from "@/lib/address";
import { proposeOfficerChange, waitForProposal } from "@/lib/groups/calls";
import { personProblem } from "@/lib/groups/forms";
import { Points } from "../ui/points";
import { TextField } from "../ui/text-field";
import { useAction } from "../use-action";
import { ChangeSummary } from "./change-summary";
import { OfficerForm, type OfficerFormProps } from "./officer-form";
import { useDialog } from "./use-dialog";

export function ReplaceOfficerForm({
  groupId,
  group,
  officer,
  onChanged,
  onClose,
}: OfficerFormProps) {
  const id = useId();
  const [problem, setProblem] = useState<string>();
  const checking = useAction();
  const { open, dialog } = useDialog(onChanged, onClose);
  const others = group.officers.filter((address) => address !== officer);

  async function review(form: FormData) {
    const old = String(form.get("old"));
    const replacement = String(form.get("new")).trim();
    const found = group.officers.includes(replacement)
      ? "That person is already an officer."
      : await personProblem(replacement);
    setProblem(found);
    if (found) return;
    open({
      title: "Propose this change?",
      review: (
        <div className="space-y-4">
          <ChangeSummary old={old} replacement={replacement} viewer={officer} />
          <Points>
            <li>Nothing changes until another officer approves it.</li>
            <li>
              The officer who is leaving cannot approve it. The proposal lasts 14
              days.
            </li>
            <li>This replaces any change you proposed before.</li>
          </Points>
        </div>
      ),
      confirm: "Propose change",
      call: proposeOfficerChange(officer, groupId, old, replacement),
      done: async () => {
        await waitForProposal(groupId, officer, replacement);
        return {
          tone: "success",
          message:
            "You proposed the change. Ask another officer to open this page and approve it.",
        };
      },
    });
  }

  return (
    <OfficerForm
      title="Replace an officer"
      checking={checking}
      onSubmit={review}
      onClose={onClose}
      dialog={dialog}
    >
      <div className="space-y-2">
        <label htmlFor={id} className="block font-semibold">
          Officer who is leaving
        </label>
        <select
          id={id}
          name="old"
          aria-describedby={`${id}-hint`}
          className="min-h-12 w-full rounded-control border border-control bg-surface px-4 text-lg"
        >
          {others.map((address) => (
            <option key={address} value={address}>
              {shortAddress(address)}
            </option>
          ))}
        </select>
        <p id={`${id}-hint`} className="text-sm text-muted">
          You will see the full address before you confirm. To replace yourself,
          ask another officer to propose it.
        </p>
      </div>
      <TextField
        name="new"
        label="New officer’s wallet address"
        error={problem}
        autoCapitalize="characters"
        spellCheck={false}
        className="text-base!"
      />
    </OfficerForm>
  );
}
