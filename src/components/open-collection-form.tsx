"use client";

import { useRouter } from "next/navigation";
import { type SubmitEvent, useState } from "react";
import { parseCollectionId } from "@/lib/collections";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

export function OpenCollectionForm() {
  const router = useRouter();
  const [invalid, setInvalid] = useState(false);

  function open(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get("collection");
    const id = parseCollectionId(String(text));
    setInvalid(id === undefined);
    if (id !== undefined) router.push(`/collections/${id}`);
  }

  return (
    <Card>
      <form onSubmit={open} noValidate className="space-y-3">
        <label htmlFor="collection" className="block text-lg font-semibold">
          Collection number
        </label>
        <div className="flex gap-3">
          <input
            id="collection"
            name="collection"
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={invalid}
            aria-describedby={invalid ? "collection-error" : undefined}
            className="min-h-12 w-full min-w-0 rounded-control border border-control bg-surface px-4 text-lg tabular-nums"
          />
          <Button type="submit" variant="secondary">
            Open
          </Button>
        </div>
        {invalid && (
          <p id="collection-error" role="alert" className="text-danger">
            Enter the number an officer gave you, such as 4.
          </p>
        )}
      </form>
    </Card>
  );
}
