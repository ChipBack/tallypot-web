import { xdr } from "@stellar/stellar-sdk";
import type { Result } from "@stellar/stellar-sdk/contract";
import { config } from "../config";
import { newestIds, readStorage, storageKey } from "../contract-storage";
import type { Payout, PayoutStatus } from "../contract/types";
import { chipback } from "../stellar";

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
  const { ids } = await newestIds("NextPayoutId");
  if (approvedPayout !== null && !ids.includes(approvedPayout)) {
    ids.push(approvedPayout);
  }
  return (await readPayouts(ids)).filter(
    (payout) => payout.collection_id === collectionId,
  );
}

export async function getPayout(id: number): Promise<PayoutDetails> {
  const [payout] = await readPayouts([id]);
  if (!payout) throw new Error(`Payout ${id} is missing`);
  return payout;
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
