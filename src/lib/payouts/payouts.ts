import { scValToNative, xdr } from "@stellar/stellar-sdk";
import type { Result } from "@stellar/stellar-sdk/contract";
import { config } from "../config";
import { readStorage, storageKey } from "../contract-storage";
import type { Payout, PayoutStatus } from "../contract/types";
import { chipback } from "../stellar";

/** The most records one request can return. */
const BATCH = 200;
const MAX_BATCHES = 5;

export interface PayoutDetails extends Omit<Payout, "status"> {
  id: number;
  status: PayoutStatus["tag"];
}

/**
 * A collection's payouts, newest first. The contract cannot list them, but it
 * numbers all payouts in one sequence, so this reads the newest 1,000 of the
 * whole contract and keeps the ones that belong here. An older payout can be
 * missing, but never the approved one, whose number the collection holds.
 */
export async function getPayouts(
  collectionId: number,
  approvedPayout: number | null,
): Promise<PayoutDetails[]> {
  const next = await getNextPayoutId();
  const oldest = Math.max(0, next - BATCH * MAX_BATCHES);
  const ids = Array.from({ length: next - oldest }, (_, i) => next - 1 - i);
  if (approvedPayout !== null && approvedPayout < oldest) {
    ids.push(approvedPayout);
  }
  const batches = [];
  for (let start = 0; start < ids.length; start += BATCH) {
    batches.push(readPayouts(ids.slice(start, start + BATCH)));
  }
  return (await Promise.all(batches))
    .flat()
    .filter((payout) => payout.collection_id === collectionId);
}

export async function getPayout(id: number): Promise<PayoutDetails> {
  const [payout] = await readPayouts([id]);
  if (!payout) throw new Error(`Payout ${id} is missing`);
  return payout;
}

async function getNextPayoutId(): Promise<number> {
  const [contract] = await readStorage(config.contractId, [
    xdr.ScVal.scvLedgerKeyContractInstance(),
  ]);
  if (contract?.type !== "scvContractInstance") {
    throw new Error("The contract is missing");
  }
  const key = storageKey("NextPayoutId").toXdr("base64");
  const next = contract.instance.storage?.find(
    (entry) => entry.key.toXdr("base64") === key,
  );
  // The contract writes the number with the first payout.
  return next ? (scValToNative(next.val) as number) : 0;
}

async function readPayouts(ids: number[]): Promise<PayoutDetails[]> {
  const records = await readStorage(
    config.contractId,
    ids.map((id) => storageKey("Payout", xdr.ScVal.scvU32(id))),
  );
  return records.flatMap((record, index) => {
    if (!record) return [];
    // `get_payout` returns the stored record as it is.
    const payout = (
      chipback.spec.funcResToNative("get_payout", record) as Result<Payout>
    ).unwrap();
    return [{ ...payout, id: ids[index]!, status: payout.status.tag }];
  });
}
