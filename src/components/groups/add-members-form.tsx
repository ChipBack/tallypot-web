"use client";

import { useId, useState } from "react";
import { addMembers, waitForMembers } from "@/lib/groups/calls";
import { MAX_NEW_MEMBERS, readNewMembers } from "@/lib/groups/forms";
import { useAction } from "../use-action";
import { AddressList } from "./address-list";
import { OfficerForm, type OfficerFormProps } from "./officer-form";
import { useDialog } from "./use-dialog";

export function AddMembersForm({
  groupId,
  group,
  officer,
  onChanged,
  onClose,
}: OfficerFormProps) {
  const id = useId();
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string>();
  const checking = useAction();
  const { open, dialog } = useDialog(onChanged, onClose);

  async function review() {
    setProblem(undefined);
    const result = await readNewMembers(text, groupId);
    if ("problem" in result) return setProblem(result.problem);
    const { added, skipped } = result;
    const people = added.length === 1 ? "1 person" : `${added.length} people`;
    open({
      title: `Add ${people}?`,
      review: (
        <div className="space-y-4">
          <p>
            Members can pay into this group’s collections. They cannot be removed
            later.
            {skipped > 0 &&
              ` We left out ${skipped} who ${skipped === 1 ? "is" : "are"} already in the group.`}
          </p>
          <AddressList addresses={added} viewer={officer} />
        </div>
      ),
      confirm: `Add ${people}`,
      call: addMembers(officer, groupId, added),
      done: async () => {
        await waitForMembers(groupId, added);
        return { tone: "success", message: `You added ${people}.` };
      },
    });
  }

  return (
    <OfficerForm
      title="Add members"
      checking={checking}
      onSubmit={review}
      onClose={onClose}
      dialog={dialog}
    >
      <div className="space-y-2">
        <label htmlFor={id} className="block font-semibold">
          Wallet addresses
        </label>
        <textarea
          id={id}
          rows={5}
          value={text}
          onChange={(event) => setText(event.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={problem !== undefined}
          aria-describedby={`${id}-hint${problem ? ` ${id}-error` : ""}`}
          className={`w-full min-w-0 rounded-control border bg-surface px-4 py-3 text-base break-all ${problem ? "border-danger" : "border-control"}`}
        />
        <p id={`${id}-hint`} className="text-sm text-muted">
          Up to {MAX_NEW_MEMBERS} at a time, one on each line. Members copy their
          address from their wallet page.
        </p>
        {problem && (
          <p id={`${id}-error`} role="alert" className="text-danger wrap-anywhere">
            {problem}
          </p>
        )}
      </div>
      <p className="text-sm text-muted">
        Officers can only pay in if they are members too.{" "}
        <button
          type="button"
          className="min-h-11 cursor-pointer text-base text-primary underline underline-offset-4"
          onClick={() =>
            setText([text.trim(), ...group.officers].filter(Boolean).join("\n"))
          }
        >
          Add all the officers to the list
        </button>
      </p>
    </OfficerForm>
  );
}
