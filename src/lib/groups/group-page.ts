import { Address, scValToNative, xdr } from "@stellar/stellar-sdk";
import {
  type CollectionDetails,
  getGroup,
  MEMBERS_PER_PAGE,
  readResult,
  type Viewer,
} from "../collections";
import { config } from "../config";
import { newestIds, readStorage, storageKey } from "../contract-storage";
import type { Collection, Group, OfficerChange } from "../contract/types";
import { noteLedgerTime } from "../ledger-clock";
import { chipback, rpcServer } from "../stellar";
import { collectionStatus } from "./collection-status";
import { findMembers } from "./members";
import type { Proposal } from "./proposals";

export interface GroupPageData {
  id: number;
  group: Group;
  members: string[];
  /** Officers who cannot pay, because the contract lets only members do that. */
  officersNotMembers: string[];
  /** Which page of members this is, from 0. */
  membersPage: number;
  /** Newest first. */
  collections: CollectionDetails[];
  /** False if older collections could be missing from the list. */
  hasAllCollections: boolean;
  proposals: Proposal[];
  /** Missing when nobody is signed in. */
  viewer?: Viewer;
  /** The network's time, in seconds, when this was read. */
  ledgerTime: number;
}

/** Everything the group page shows. It all comes from the contract. */
export async function loadGroupPage(
  id: number,
  viewerAddress: string | undefined,
  membersPage: number,
): Promise<GroupPageData> {
  const group = await getGroup(id);
  const { closeTime } = await rpcServer.getLatestLedger();
  const ledgerTime = Number(closeTime);
  noteLedgerTime(ledgerTime);
  const [members, collections, proposals, known] = await Promise.all([
    getMembers(id, membersPage),
    getCollections(id, ledgerTime),
    getProposals(id, group.officers),
    // A set, because the RPC refuses a request that has the same key twice.
    findMembers(id, [
      ...new Set([...group.officers, ...(viewerAddress ? [viewerAddress] : [])]),
    ]),
  ]);
  return {
    id,
    group,
    members,
    officersNotMembers: group.officers.filter((officer) => !known.has(officer)),
    membersPage,
    ...collections,
    proposals,
    viewer: viewerAddress
      ? {
          address: viewerAddress,
          isMember: known.has(viewerAddress),
          isOfficer: group.officers.includes(viewerAddress),
        }
      : undefined,
    ledgerTime,
  };
}

/** The shortest wait before a payout that this contract accepts, in seconds. */
export async function getShortestWait(): Promise<number> {
  return Number((await chipback.get_min_notice()).result);
}

async function getMembers(id: number, page: number): Promise<string[]> {
  return readResult(
    await chipback.get_members({
      group_id: id,
      start: page * MEMBERS_PER_PAGE,
      limit: MEMBERS_PER_PAGE,
    }),
  );
}

/**
 * The contract cannot list a group's collections, so this looks through the
 * newest ones of the whole contract and keeps the ones that belong here.
 */
async function getCollections(
  groupId: number,
  ledgerTime: number,
): Promise<Pick<GroupPageData, "collections" | "hasAllCollections">> {
  const { ids, hasAll } = await newestIds("NextCollectionId");
  const records = await readStorage(
    config.contractId,
    ids.map((id) => storageKey("Collection", xdr.ScVal.scvU32(id))),
  );
  const collections = records.flatMap((record, index) => {
    if (!record) return [];
    const collection = scValToNative(record) as Collection;
    if (collection.group_id !== groupId) return [];
    const status = collectionStatus(collection, ledgerTime);
    return [{ ...collection, id: ids[index]!, status }];
  });
  return { collections, hasAllCollections: hasAll };
}

/** Each officer has one slot, so there are never more than five to read. */
export async function getProposals(
  groupId: number,
  officers: string[],
): Promise<Proposal[]> {
  const records = await readStorage(
    config.contractId,
    officers.map((officer) =>
      storageKey(
        "OfficerChange",
        xdr.ScVal.scvU32(groupId),
        Address.fromString(officer).toScVal(),
      ),
    ),
  );
  return records.flatMap((record, index) =>
    record
      ? [
          {
            ...(scValToNative(record) as OfficerChange),
            proposer: officers[index]!,
          },
        ]
      : [],
  );
}
