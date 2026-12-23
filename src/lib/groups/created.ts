import { type rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { config } from "../config";
import { waitFor } from "../reads";
import { rpcServer } from "../stellar";

export type ContractEvent = Pick<
  rpc.Api.EventResponse,
  "txHash" | "topic" | "value"
>;

/** A call we sent, to find the event that it left behind. */
export interface SentCreation {
  /** The latest ledger before it was sent. */
  since: number;
  /** Missing if the relay's reply was lost. */
  hash: string | undefined;
}

/** The number of the group that this person just created. */
export function findCreatedGroup(
  creator: string,
  sent: SentCreation,
): Promise<number | undefined> {
  return findEvent("group_created", 1, sent, isGroupBy(creator));
}

/** The number of the collection that was just opened in this group. */
export function findOpenedCollection(
  groupId: number,
  title: string,
  sent: SentCreation,
): Promise<number | undefined> {
  return findEvent("collection_opened", 2, sent, isCollection(groupId, title));
}

type Matches = (event: ContractEvent) => boolean;

export function isGroupBy(creator: string): Matches {
  return ({ value }) =>
    (scValToNative(value) as { creator: string }).creator === creator;
}

export function isCollection(groupId: number, title: string): Matches {
  return ({ topic, value }) =>
    scValToNative(topic[1]!) === groupId &&
    (scValToNative(value) as { title: string }).title === title;
}

/** In these events, the last of the IDs is the number of what was made. */
async function findEvent(
  name: string,
  idCount: number,
  { since, hash }: SentCreation,
  isOurs: Matches,
): Promise<number | undefined> {
  const topic = [
    xdr.ScVal.scvSymbol(name).toXdr("base64"),
    ...Array<string>(idCount).fill("*"),
  ];
  return waitFor(async () => {
    const { events } = await rpcServer.getEvents({
      startLedger: since,
      filters: [
        { type: "contract", contractIds: [config.contractId], topics: [topic] },
      ],
    });
    return pickCreatedId(events, hash, isOurs);
  });
}

/**
 * Goes by the transaction. Without its hash, what we asked for tells us which
 * event it is: this browser sends one call at a time.
 */
export function pickCreatedId(
  events: ContractEvent[],
  hash: string | undefined,
  isOurs: Matches,
): number | undefined {
  const event = events.findLast((candidate) =>
    hash ? candidate.txHash === hash : isOurs(candidate),
  );
  const id = event?.topic.at(-1);
  return id && (scValToNative(id) as number);
}
