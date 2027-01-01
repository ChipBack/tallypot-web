"use client";

import { useState } from "react";
import { addOfficersLabel } from "@/lib/groups/officer-members";
import type { Action } from "../action-dialog";
import { PeopleChoice } from "../names/people-choice";
import { Button } from "../ui/button";
import { addMembersAction } from "./group-actions";

/** Officers need not be members. Only the ones who want to pay have to be added. */
export function AddOfficersForm({
  groupId,
  officer,
  officersNotMembers,
  onAction,
  onClose,
}: {
  groupId: number;
  /** The officer who is adding people. */
  officer: string;
  officersNotMembers: string[];
  onAction: (action: Action) => void;
  onClose: () => void;
}) {
  const [ticked, setTicked] = useState<string[]>([]);
  // Somebody else can have added one of them in the meantime.
  const chosen = ticked.filter((address) =>
    officersNotMembers.includes(address),
  );

  return (
    <div className="space-y-5 border-t border-border pt-5">
      <h3 className="text-lg font-semibold">Add officers as members</h3>
      <PeopleChoice
        type="checkbox"
        legend="Who also wants to pay"
        hint="Officers can run the group without paying. Add the ones who also want to pay. A member cannot be removed later."
        addresses={officersNotMembers}
        chosen={chosen}
        viewer={officer}
        onChoose={(address, isChosen) =>
          setTicked(
            isChosen
              ? [...chosen, address]
              : chosen.filter((other) => other !== address),
          )
        }
      />
      <Button
        className="w-full"
        disabled={chosen.length === 0}
        onClick={() => onAction(addMembersAction(officer, groupId, chosen))}
      >
        {addOfficersLabel(chosen.length)}
      </Button>
      <Button variant="secondary" className="w-full" onClick={onClose}>
        Close
      </Button>
    </div>
  );
}
