import { scValToNative, xdr } from "@stellar/stellar-sdk";
import { config } from "../config";
import { newestIds, readStorage, storageKey } from "../contract-storage";
import type { Group } from "../contract/types";
import { xlmContractId } from "../stellar";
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
 * Looks through the newest groups of the whole contract. Only when there are
 * older ones do we need the backend to tell us which of those to look at. Names
 * and roles always come from the contract, so a replaced officer never looks
 * like one here.
 */
export async function loadMyGroups(
  address: string | undefined,
  recent: number[],
): Promise<MyGroups> {
  const newest = address
    ? await newestIds("NextGroupId")
    : { ids: [], hasAll: true };
  const older: WalletGroups =
    address && !newest.hasAll
      ? await fetchWalletGroups(address)
      : { ids: [], state: "current" };
  const groups = await readGroups(
    [...new Set([...recent, ...newest.ids, ...older.ids])],
    address,
  );
  const isMine = (group: GroupSummary) => group.isOfficer || group.isMember;
  return {
    mine: groups.filter(isMine).sort((a, b) => b.id - a.id),
    others: groups.filter(
      (group) => !isMine(group) && recent.includes(group.id),
    ),
    state: older.state,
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
    if (group.token !== xlmContractId) return [];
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
