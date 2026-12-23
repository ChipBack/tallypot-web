import { type rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { waitFor } from "../reads";
import { config } from "../config";
import { rpcServer } from "../stellar";

type GroupEvent = Pick<rpc.Api.EventResponse, "txHash" | "topic" | "value">;

/**
 * The number of a group that was just created, from the event its own
 * transaction left behind. `since` is a ledger from before it was sent.
 */
export function findCreatedGroup(
  creator: string,
  since: number,
  hash: string | undefined,
): Promise<number | undefined> {
  return waitFor(async () => {
    const { events } = await rpcServer.getEvents({
      startLedger: since,
      filters: [
        {
          type: "contract",
          contractIds: [config.contractId],
          topics: [[xdr.ScVal.scvSymbol("group_created").toXdr("base64"), "*"]],
        },
      ],
    });
    return pickCreatedGroup(events, creator, hash);
  });
}

/**
 * Without a hash, because the relay's reply was lost, the creator tells us
 * which event it is: this browser sends one call at a time.
 */
export function pickCreatedGroup(
  events: GroupEvent[],
  creator: string,
  hash: string | undefined,
): number | undefined {
  const event = events.findLast(({ txHash, value }) =>
    hash
      ? txHash === hash
      : (scValToNative(value) as { creator: string }).creator === creator,
  );
  const id = event?.topic[1];
  return id && (scValToNative(id) as number);
}
