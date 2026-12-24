"use client";

import { useId, useState } from "react";
import { Address } from "../ui/address";
import { Button } from "../ui/button";
import { Choice } from "../ui/choice";

const STEP = 20;

/** People to pick from, by whole address, with the names they typed. */
export function PeopleChoice({
  type,
  legend,
  hint,
  addresses,
  chosen,
  viewer,
  onChoose,
}: {
  type: "radio" | "checkbox";
  legend: string;
  hint: string;
  addresses: string[];
  chosen: string[];
  viewer: string;
  onChoose: (address: string, isChosen: boolean) => void;
}) {
  const id = useId();
  const [shown, setShown] = useState(STEP);

  return (
    <fieldset aria-describedby={id} className="min-w-0 space-y-3">
      <legend className="font-semibold">{legend}</legend>
      <p id={id} className="text-sm text-pretty text-muted">
        {hint}
      </p>
      {addresses.slice(0, shown).map((address) => (
        <Choice
          key={address}
          type={type}
          name={id}
          checked={chosen.includes(address)}
          onChange={(event) => onChoose(address, event.target.checked)}
        >
          <span className="text-sm">
            <Address address={address} viewer={viewer} />
          </span>
        </Choice>
      ))}
      {addresses.length > shown && (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => setShown(shown + STEP)}
        >
          Show more
        </Button>
      )}
    </fieldset>
  );
}
