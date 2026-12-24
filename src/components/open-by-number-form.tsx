"use client";

import { useRouter } from "next/navigation";
import { type SubmitEvent, useId, useState } from "react";
import { parseId } from "@/lib/collections";
import { readGroupText, rememberCode } from "@/lib/names/invite";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { FieldProblem } from "./ui/field-problem";

const PAGES = {
  collection: {
    label: "Collection number",
    path: "/collections",
    hint: undefined,
    problem: "Enter the number an officer gave you, such as 4.",
  },
  group: {
    label: "Group number or invite link",
    path: "/groups",
    hint: "Paste the invite if you use ChipBack from your Home Screen. The app then knows the names in your group.",
    problem: "Enter a group number, such as 4, or paste the whole invite.",
  },
};

export function OpenByNumberForm({ kind }: { kind: keyof typeof PAGES }) {
  const { label, path, hint, problem } = PAGES[kind];
  const field = useId();
  const router = useRouter();
  const [invalid, setInvalid] = useState(false);

  function open(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("number"));
    const invite = kind === "group" ? readGroupText(text) : undefined;
    const id = invite?.id ?? parseId(text);
    setInvalid(id === undefined);
    if (id === undefined) return;
    if (invite?.code) rememberCode(id, invite.code);
    router.push(`${path}/${id}`);
  }

  return (
    <Card>
      <form onSubmit={open} noValidate className="space-y-3">
        <label htmlFor={field} className="block font-medium">
          {label}
        </label>
        <div className="flex gap-3">
          <input
            id={field}
            name="number"
            inputMode={kind === "group" ? "text" : "numeric"}
            autoComplete="off"
            aria-invalid={invalid}
            aria-describedby={`${field}-hint ${field}-error`}
            className="min-h-12 w-full min-w-0 rounded-control border border-control bg-background px-4 text-lg tabular-nums"
          />
          <Button type="submit" variant="secondary">
            Open
          </Button>
        </div>
        {hint && (
          <p id={`${field}-hint`} className="text-sm text-pretty text-muted">
            {hint}
          </p>
        )}
        {invalid && (
          <FieldProblem id={`${field}-error`}>
            {problem}
          </FieldProblem>
        )}
      </form>
    </Card>
  );
}
