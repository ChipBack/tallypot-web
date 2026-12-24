"use client";

import { useCallback, useState } from "react";
import { shortAddress } from "@/lib/address";
import { UserError } from "@/lib/errors";
import { MAX_ADDRESSES } from "@/lib/groups/addresses";
import { findMissingWallets } from "@/lib/groups/missing-wallets";
import { findWaiting } from "@/lib/names/waiting";
import { addMembersAction } from "../groups/group-actions";
import type { GroupPartProps } from "../groups/group-view";
import { Button } from "../ui/button";
import { Notice } from "../ui/notice";
import { useAction } from "../use-action";
import { useLoad } from "../use-load";
import { useNames } from "./names-provider";
import { PeopleChoice } from "./people-choice";

/** For officers: who saved a name with the invite link and is not a member yet. */
export function JoinedPeople({
  data: { id, group },
  officer,
  onAction,
}: Pick<GroupPartProps, "data" | "onAction"> & { officer: string }) {
  const { names } = useNames();
  const { data: waiting = [] } = useLoad(
    // The page reads the group again and again, so this stays up to date with it.
    useCallback(() => findWaiting(id, group, names), [id, group, names]),
  );
  const [ticked, setTicked] = useState<string[]>([]);
  const { pending, error, run } = useAction();
  const chosen = waiting.filter((address) => ticked.includes(address));
  if (waiting.length === 0) return null;

  async function review() {
    const [missing] = await findMissingWallets(chosen);
    if (missing) {
      throw new UserError(
        `There is no wallet at ${shortAddress(missing)}, so leave it out.`,
      );
    }
    onAction(addMembersAction(officer, id, chosen));
  }

  return (
    <div className="space-y-4 border-y border-border py-5">
      <PeopleChoice
        type="checkbox"
        legend={
          waiting.length === 1
            ? "1 person wants to join"
            : `${waiting.length} people want to join`
        }
        hint="Anyone with the invite link can type any name. Check the address with the person before you add them."
        addresses={waiting}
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
      {chosen.length > MAX_ADDRESSES && (
        <Notice tone="warning">
          You can add {MAX_ADDRESSES} people at a time.
        </Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}
      <Button
        className="w-full"
        disabled={
          pending || chosen.length === 0 || chosen.length > MAX_ADDRESSES
        }
        onClick={() => run(review)}
      >
        {pending
          ? "Checking…"
          : chosen.length === 0
            ? "Pick who to add"
            : `Add the ${chosen.length} you picked`}
      </Button>
    </div>
  );
}
