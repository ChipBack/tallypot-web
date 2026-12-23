"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { openCollection } from "@/lib/groups/calls";
import {
  type CollectionProblems,
  mostRaised,
  noticeChoices,
  readCollection,
  usualNotice,
} from "@/lib/groups/forms";
import { getMinNotice } from "@/lib/groups/read";
import { formatDate, formatDuration } from "@/lib/time";
import { Amount } from "../ui/amount";
import { Notice } from "../ui/notice";
import { Points } from "../ui/points";
import { TextField } from "../ui/text-field";
import { useAction } from "../use-action";
import { useLoad } from "../use-load";
import { OfficerForm, type OfficerFormProps } from "./officer-form";
import { useDialog } from "./use-dialog";

export function OpenCollectionForm({
  groupId,
  group,
  officer,
  onChanged,
  onClose,
}: OfficerFormProps) {
  const id = useId();
  const [problems, setProblems] = useState<CollectionProblems>({});
  const checking = useAction();
  const minNotice = useLoad(getMinNotice);
  const { open, dialog } = useDialog(onChanged, onClose);
  const choices = minNotice.data ? noticeChoices(minNotice.data) : [];

  async function review(form: FormData) {
    setProblems({});
    const result = readCollection(form);
    if ("problems" in result) return setProblems(result.problems);
    const { collection } = result;
    const { title, amount, target, deadline, notice } = collection;
    const most = mostRaised(amount, group.member_count);
    const { call, findId } = openCollection(officer, groupId, collection);
    open({
      title: `Open “${title}”?`,
      review: (
        <div className="space-y-4">
          {target > most && (
            <Notice tone="warning">
              This target cannot be reached yet. The group has{" "}
              {group.member_count}{" "}
              {group.member_count === 1 ? "member" : "members"}, who can pay{" "}
              <Amount stroops={most} /> in total. Add more members before the
              deadline.
            </Notice>
          )}
          <Points>
            <li>
              Each member pays <Amount stroops={amount} />, once.
            </li>
            <li>
              The target is <Amount stroops={target} /> by{" "}
              {formatDate(deadline)}. If it is missed, everyone can get their
              money back.
            </li>
            <li>
              Each approved payout waits {formatDuration(Number(notice))}. Until it is
              paid, any member who paid can take back their share and leave.
            </li>
            <li>None of this can be changed later.</li>
          </Points>
        </div>
      ),
      confirm: "Open collection",
      call,
      done: async () => {
        const created = await findId();
        return {
          tone: "success",
          message:
            created === undefined ? (
              "The collection is open. It will appear on this page soon."
            ) : (
              <>
                The collection is open.{" "}
                <Link
                  href={`/collections/${created}`}
                  className="font-semibold underline underline-offset-4"
                >
                  Go to collection {created}
                </Link>
              </>
            ),
        };
      },
    });
  }

  return (
    <OfficerForm
      title="Open a collection"
      checking={checking}
      onSubmit={review}
      onClose={onClose}
      dialog={dialog}
    >
      <TextField
        name="title"
        label="What is it for?"
        error={problems.title}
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
        hint={`The group has ${group.member_count} ${group.member_count === 1 ? "member" : "members"}.`}
        error={problems.target}
      />
      <TextField
        name="deadline"
        type="datetime-local"
        label="Deadline"
        hint="In your own time zone, within the next 90 days."
        error={problems.deadline}
      />
      <div className="space-y-2">
        <label htmlFor={id} className="block font-semibold">
          Wait before each payout
        </label>
        {minNotice.data ? (
          <select
            id={id}
            name="notice"
            defaultValue={String(usualNotice(choices))}
            aria-describedby={`${id}-hint`}
            className="min-h-12 w-full rounded-control border border-control bg-surface px-4 text-lg"
          >
            {choices.map((notice) => (
              <option key={String(notice)} value={String(notice)}>
                {formatDuration(Number(notice))}
              </option>
            ))}
          </select>
        ) : (
          <Notice tone={minNotice.error ? "error" : "info"}>
            {minNotice.error ?? "Loading the choices…"}
          </Notice>
        )}
        <p id={`${id}-hint`} className="text-sm text-muted">
          Members can use this time to take back their share if they do not agree
          with a payout. A day or more is best with real money.
        </p>
      </div>
    </OfficerForm>
  );
}
