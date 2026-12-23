import { scValToNative, xdr } from "@stellar/stellar-sdk";
import { config } from "../config";
import { readStorage, storageKey } from "../contract-storage";
import type { Group } from "../contract/types";
import { areMembers } from "./members";
import { fetchWalletGroups, type WalletGroups } from "./wallet-groups";

export interface GroupSummary {
  id: number;
  name: string;
  memberCount: number;
  isOfficer: boolean;
  isMember: boolean;
}

export interface MyGroups {
  /** Newest first. */
  mine: GroupSummary[];
  /** Opened in this browser, but this wallet has no part in them. */
  others: GroupSummary[];
  /** Whether the list of `mine` can be trusted to be complete. */
  state: WalletGroups["state"];
}

/**
 * The backend only tells us which groups to look at. Names and roles come from
 * the contract, so a replaced officer never looks like one here.
 */
export async function loadMyGroups(
  address: string | undefined,
  recent: number[],
): Promise<MyGroups> {
  const { ids, state }: WalletGroups = address
    ? await fetchWalletGroups(address)
    : { ids: [], state: "current" };
  const groups = await readGroups([...new Set([...recent, ...ids])], address);
  const isMine = (group: GroupSummary) => group.isOfficer || group.isMember;
  return {
    mine: groups.filter(isMine).sort((a, b) => b.id - a.id),
    others: groups.filter(
      (group) => !isMine(group) && recent.includes(group.id),
    ),
    state,
  };
}

async function readGroups(
  ids: number[],
  address: string | undefined,
): Promise<GroupSummary[]> {
  const [records, memberships] = await Promise.all([
    readStorage(
      config.contractId,
      ids.map((id) => storageKey("Group", xdr.ScVal.scvU32(id))),
    ),
    address ? areMembers(ids.map((id) => [id, address])) : [],
  ]);
  return records.flatMap((record, index) => {
    if (!record) return [];
    const group = scValToNative(record) as Group;
    return [
      {
        id: ids[index]!,
        name: group.name,
        memberCount: group.member_count,
        isOfficer: address !== undefined && group.officers.includes(address),
        isMember: memberships[index] ?? false,
      },
    ];
  });
}
