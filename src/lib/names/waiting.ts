import type { Group } from "../contract/types";
import { findMembers } from "../groups/members";
import type { Names } from "./name";

/** The addresses that joined with the link and still need an officer to add them. */
export async function findWaiting(
  groupId: number,
  group: Pick<Group, "officers">,
  names: Names | undefined,
): Promise<string[]> {
  const joined = names ? [...names.keys()] : [];
  return pickWaiting(joined, group.officers, await findMembers(groupId, joined));
}

/** Leaves out officers, because the page already offers to add those. */
export function pickWaiting(
  joined: string[],
  officers: string[],
  members: ReadonlySet<string>,
): string[] {
  return joined.filter(
    (address) => !members.has(address) && !officers.includes(address),
  );
}
