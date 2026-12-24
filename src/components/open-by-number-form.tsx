"use client";

import { useRouter } from "next/navigation";
import { type SubmitEvent, useId, useState } from "react";
import { parseId } from "@/lib/collections";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { FieldProblem } from "./ui/field-problem";

const PAGES = {
  collection: { label: "Collection number", path: "/collections" },
  group: { label: "Group number", path: "/groups" },
};

export function OpenByNumberForm({ kind }: { kind: keyof typeof PAGES }) {
  const { label, path } = PAGES[kind];
  const field = useId();
  const router = useRouter();
  const [invalid, setInvalid] = useState(false);

  function open(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get("number");
    const id = parseId(String(text));
    setInvalid(id === undefined);
    if (id !== undefined) router.push(`${path}/${id}`);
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
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={invalid}
            aria-describedby={invalid ? `${field}-error` : undefined}
            className="min-h-12 w-full min-w-0 rounded-control border border-control bg-background px-4 text-lg tabular-nums"
          />
          <Button type="submit" variant="secondary">
            Open
          </Button>
        </div>
        {invalid && (
          <FieldProblem id={`${field}-error`}>
            Enter the number an officer gave you, such as 4.
          </FieldProblem>
        )}
      </form>
    </Card>
  );
}
