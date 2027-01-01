import { createGroup } from "@/lib/groups/calls";
import { findCreatedGroup } from "@/lib/groups/created";
import type { Action } from "../action-dialog";
import { Points } from "../ui/points";
import { AddressList } from "./address-list";

export function createGroupAction({
  creator,
  name,
  others,
  since,
  onCreated,
}: {
  creator: string;
  name: string;
  others: string[];
  /** The latest ledger before this is sent. */
  since: number;
  onCreated: (id: number) => void;
}): Action {
  return {
    title: `Create “${name}”?`,
    review: (
      <div className="space-y-4">
        <h3 className="font-semibold">{others.length + 1} officers</h3>
        <AddressList addresses={[creator, ...others]} viewer={creator} />
        <Points>
          <li>Check every address with the person it belongs to.</li>
          <li>
            Any two of these officers can spend what the group collects. Two of
            them can also replace a third.
          </li>
          <li>The name and the addresses are public.</li>
        </Points>
      </div>
    ),
    confirm: "Create the group",
    call: createGroup(creator, name, others),
    done: async (hash) => {
      const id = await findCreatedGroup(creator, { since, hash });
      if (id === undefined) {
        return {
          tone: "warning",
          message: `Your group was created, but we could not read its number. Do not create it again. ${hash ? "The receipt below shows the number." : "Look for it under My groups in a minute."}`,
        };
      }
      onCreated(id);
      return {
        tone: "success",
        message: `Your group is ready. It is group ${id}. Next, type your name and invite your members.`,
      };
    },
  };
}
