import { fetchGroupPage } from "../history/events";
import { loadHistory } from "../history/history";

/**
 * What a member got back from a collection, from the backend's history. Missing
 * if the backend has not seen the refund.
 */
export async function findRefund(
  groupId: number,
  collectionId: number,
  member: string,
): Promise<bigint | undefined> {
  const { events } = await loadHistory(
    (before) => fetchGroupPage(groupId, before),
    1,
    ({ type, address, ...event }) =>
      type === "refunded" &&
      address === member &&
      event.collectionId === collectionId,
  );
  return events[0]?.amount;
}
