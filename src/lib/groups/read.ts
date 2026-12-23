import { Address, nativeToScVal, scValToNative, xdr } from "@stellar/stellar-sdk";
import {
  type CollectionDetails,
  MEMBERS_PER_PAGE,
  parseCollectionId,
} from "../collections";
import { config } from "../config";
import type { Collection, Group, OfficerChange } from "../contract/types";
import { readStorage, storageKey } from "../contract-storage";
import { UserError } from "../errors";
import { estimateLedgerTime } from "../ledger-clock";
import { xlmContractId } from "../stellar";

/** The most records the network returns in one request. */
const MAX_KEYS = 200;
const BACKEND_TIMEOUT_MS = 5_000;

export type Role = "officer" | "member";

export interface GroupSummary {
  id: number;
  name: string;
  role: Role;
}

export interface GroupCollection extends Collection {
  id: number;
  status: CollectionDetails["status"];
}

export interface PendingChange extends OfficerChange {
  proposer: string;
}

/** Reads a group number from a link or a form. */
export const parseGroupId = parseCollectionId;

const u32 = (value: number) => nativeToScVal(value, { type: "u32" });
const address = (value: string) => Address.fromString(value).toScVal();

export async function getGroup(id: number): Promise<Group> {
  const [group] = await readRecords<Group>([storageKey("Group", u32(id))]);
  if (!group) throw new UserError("We could not find that group.");
  // The contract accepts any token, so amounts could be in something else.
  if (group.token !== xlmContractId) {
    throw new UserError(
      "This group does not use XLM, so ChipBack cannot show it safely.",
    );
  }
  return group;
}

/** The groups where someone is a member or an officer now, newest first. */
export async function listGroups(wallet: string): Promise<GroupSummary[]> {
  const [known, recent] = await Promise.all([
    askBackend(`/wallets/${wallet}/groups`, "groupId"),
    recentIds("NextGroupId"),
  ]);
  const ids = newestFirst(known, recent);
  const [groups, memberships] = await Promise.all([
    readRecords<Group>(ids.map((id) => storageKey("Group", u32(id)))),
    readRecords<true>(
      ids.map((id) => storageKey("Member", u32(id), address(wallet))),
    ),
  ]);
  return ids.flatMap((id, index) => {
    const group = groups[index];
    if (!group || group.token !== xlmContractId) return [];
    const role = group.officers.includes(wallet)
      ? "officer"
      : memberships[index] && "member";
    return role ? [{ id, name: group.name, role }] : [];
  });
}

/** A group's collections, newest first. */
export async function listCollections(
  groupId: number,
): Promise<GroupCollection[]> {
  const [known, recent] = await Promise.all([
    askBackend(`/groups/${groupId}/history`, "collectionId"),
    recentIds("NextCollectionId"),
  ]);
  const ids = newestFirst(known, recent);
  const collections = await readRecords<Collection>(
    ids.map((id) => storageKey("Collection", u32(id))),
  );
  return ids.flatMap((id, index) => {
    const collection = collections[index];
    return collection?.group_id === groupId
      ? [{ ...collection, id, status: statusOf(collection) }]
      : [];
  });
}

/** One page of members, in the order they were added. */
export async function getMembers(
  groupId: number,
  start: number,
  memberCount: number,
): Promise<string[]> {
  const size = Math.max(0, Math.min(MEMBERS_PER_PAGE, memberCount - start));
  const members = await readRecords<string>(
    Array.from({ length: size }, (_, index) =>
      storageKey("MemberAt", u32(groupId), u32(start + index)),
    ),
  );
  return members.filter((member) => member !== undefined);
}

/** Which of these people are members, in the same order. */
export async function areMembers(
  groupId: number,
  people: string[],
): Promise<boolean[]> {
  const records = await readRecords<true>(
    people.map((person) => storageKey("Member", u32(groupId), address(person))),
  );
  return records.map((record) => record === true);
}

/** Officer changes that can still be approved. */
export async function getPendingChanges(
  groupId: number,
  officers: string[],
): Promise<PendingChange[]> {
  const changes = await readRecords<OfficerChange>(
    officers.map((officer) =>
      storageKey("OfficerChange", u32(groupId), address(officer)),
    ),
  );
  return changes.flatMap((change, index) =>
    change &&
    change.expires_at >= networkTime() &&
    officers.includes(change.old) &&
    !officers.includes(change.new)
      ? [{ ...change, proposer: officers[index]! }]
      : [],
  );
}

/** The shortest wait before a payout that the contract allows, in seconds. */
export async function getMinNotice(): Promise<bigint> {
  const value = await readSetting("MinNotice");
  if (typeof value !== "bigint") throw new Error("MinNotice is missing");
  return value;
}

/** The ID the next group or collection will get. IDs count up from 0. */
export async function nextId(
  counter: "NextGroupId" | "NextCollectionId",
): Promise<number> {
  return Number((await readSetting(counter)) ?? 0);
}

/** The same rules as `status` in the contract. */
export function statusOf(
  { total, target, deadline }: Collection,
  now = networkTime(),
): GroupCollection["status"] {
  if (total >= target) return "Funded";
  return now <= deadline ? "Open" : "Failed";
}

/** Reads records of the ChipBack contract, with undefined for a missing one. */
export async function readRecords<T>(
  keys: xdr.ScVal[],
): Promise<(T | undefined)[]> {
  const batches: Promise<(xdr.ScVal | undefined)[]>[] = [];
  for (let start = 0; start < keys.length; start += MAX_KEYS) {
    batches.push(
      readStorage(config.contractId, keys.slice(start, start + MAX_KEYS)),
    );
  }
  return (await Promise.all(batches))
    .flat()
    .map((value) => value && (scValToNative(value) as T));
}

function networkTime(): bigint {
  return BigInt(estimateLedgerTime());
}

/** Settings and counters are kept together in the contract's own record. */
async function readSetting(name: string): Promise<unknown> {
  const [record] = await readStorage(config.contractId, [
    xdr.ScVal.scvLedgerKeyContractInstance(),
  ]);
  if (record?.type !== "scvContractInstance") {
    throw new Error("The contract was not found");
  }
  const wanted = storageKey(name).toXdr("base64");
  const entry = record.instance.storage?.find(
    ({ key }) => key.toXdr("base64") === wanted,
  );
  return entry && scValToNative(entry.val);
}

/**
 * The newest IDs, as many as fit in one request. They are read from the contract
 * so that lists work, and show new things at once, even without the backend.
 */
async function recentIds(
  counter: "NextGroupId" | "NextCollectionId",
): Promise<number[]> {
  const next = await nextId(counter);
  const count = Math.min(next, MAX_KEYS);
  return Array.from({ length: count }, (_, index) => next - count + index);
}

/**
 * IDs from the backend, which also knows the older ones. It is only a helper, so
 * the lists carry on without it, and check every ID against the contract.
 */
async function askBackend(path: string, field: string): Promise<number[]> {
  if (!config.backendUrl) return [];
  try {
    const response = await fetch(
      `${config.backendUrl.replace(/\/$/, "")}${path}`,
      { signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS) },
    );
    if (!response.ok) return [];
    const rows = (await response.json()) as Record<string, unknown>[];
    return rows.map((row) => row[field]).filter(isId);
  } catch {
    return [];
  }
}

function isId(value: unknown): value is number {
  return Number.isInteger(value) && parseGroupId(String(value)) !== undefined;
}

function newestFirst(...lists: number[][]): number[] {
  return [...new Set(lists.flat())].sort((a, b) => b - a);
}
