import { Address, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { config } from "./config";
import { readStorage, storageKey } from "./contract-storage";
import type {
  Collection,
  CollectionStatus,
  Group,
  MemberPayment,
} from "./contract/types";
import { contractErrorCode, contractErrorMessage } from "./contract-errors";
import { UserError } from "./errors";
import { noteLedgerTime } from "./ledger-clock";
import { getPayouts, type PayoutDetails } from "./payouts/payouts";
import { chipback, rpcServer, xlmContractId } from "./stellar";

const MAX_ID = 2 ** 32 - 1;

/** The most rows the contract returns at once. */
export const MEMBERS_PER_PAGE = 20;

export interface CollectionDetails extends Collection {
  id: number;
  status: CollectionStatus["tag"];
}

/** What the contract knows about the person using the app. */
export interface Viewer {
  address: string;
  isMember: boolean;
  isOfficer: boolean;
  /** Empty until they pay. */
  payment?: Omit<MemberPayment, "member" | "paid_at">;
}

export interface CollectionPageData {
  collection: CollectionDetails;
  group: Group;
  /** Newest first. */
  payouts: PayoutDetails[];
  members: MemberPayment[];
  /** Which page of members this is, from 0. */
  membersPage: number;
  /** Missing when nobody is signed in. */
  viewer?: Viewer;
  /** The network's time, in seconds, when this was read. */
  ledgerTime: number;
}

/** Reads a group or collection number from a link or a form. */
export function parseId(text: string): number | undefined {
  if (!/^\d{1,10}$/.test(text.trim())) return undefined;
  const id = Number(text);
  return id <= MAX_ID ? id : undefined;
}

/** Everything the collection page shows. It all comes from the contract. */
export async function loadCollectionPage(
  id: number,
  viewerAddress: string | undefined,
  membersPage: number,
): Promise<CollectionPageData> {
  const collection = await getCollection(id);
  const [group, members, payouts, payment, { closeTime }] = await Promise.all([
    getGroup(collection.group_id),
    getMembers(id, membersPage),
    getPayouts(id, collection.approved_payout),
    viewerAddress ? readMembership(collection, viewerAddress) : undefined,
    rpcServer.getLatestLedger(),
  ]);
  const ledgerTime = Number(closeTime);
  noteLedgerTime(ledgerTime);
  return {
    collection,
    group,
    payouts,
    members,
    membersPage,
    viewer: viewerAddress
      ? {
          address: viewerAddress,
          isMember: false,
          ...payment,
          isOfficer: group.officers.includes(viewerAddress),
        }
      : undefined,
    ledgerTime,
  };
}

async function getCollection(id: number): Promise<CollectionDetails> {
  const { collection, status } = readResult(
    await chipback.get_collection({ collection_id: id }),
  );
  return { ...collection, id, status: status.tag };
}

export async function getGroup(id: number): Promise<Group> {
  const group = readResult(await chipback.get_group({ group_id: id }));
  // The contract accepts any token, so an amount could be in something else.
  if (group.token !== xlmContractId) {
    throw new UserError(
      "This group does not use XLM, so ChipBack cannot show it safely.",
    );
  }
  return group;
}

async function getMembers(id: number, page: number): Promise<MemberPayment[]> {
  return readResult(
    await chipback.get_payments({
      collection_id: id,
      start: page * MEMBERS_PER_PAGE,
      limit: MEMBERS_PER_PAGE,
    }),
  );
}

/** One person's records. `get_payments` can only list members in order. */
export async function readMembership(
  { id, group_id }: Pick<CollectionDetails, "id" | "group_id">,
  address: string,
): Promise<Pick<Viewer, "isMember" | "payment">> {
  const who = Address.fromString(address).toScVal();
  const [member, payment] = await readStorage(config.contractId, [
    storageKey("Member", xdr.ScVal.scvU32(group_id), who),
    storageKey("Payment", xdr.ScVal.scvU32(id), who),
  ]);
  return {
    isMember: member !== undefined,
    payment: payment && (scValToNative(payment) as Viewer["payment"]),
  };
}

interface ReadCall<T> {
  simulation?: rpc.Api.SimulateTransactionResponse;
  result: { unwrap(): T };
}

export function readResult<T>({ simulation, result }: ReadCall<T>): T {
  if (simulation && rpc.Api.isSimulationError(simulation)) {
    const code = contractErrorCode(simulation.error);
    if (code !== undefined) throw new UserError(contractErrorMessage(code));
  }
  return result.unwrap();
}
