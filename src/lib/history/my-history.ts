import { scValToNative, xdr } from "@stellar/stellar-sdk";
import { WAKE_TIMEOUT_MS } from "../backend";
import { config } from "../config";
import { readStorage, storageKey } from "../contract-storage";
import type { Collection, Group } from "../contract/types";
import { fetchWalletGroups } from "../groups/wallet-groups";
import { xlmContractId } from "../stellar";
import { type History, loadHistory } from "./history";
import { isOwnMoney } from "./wording";

export interface MyHistory extends History {
  /** Collection titles by ID. */
  titles: Map<number, string>;
}

/** The newest money in and out of a wallet, from all of its groups. */
export async function loadMyHistory(
  address: string,
  wanted: number,
): Promise<MyHistory> {
  const groups = await fetchWalletGroups(address, undefined, WAKE_TIMEOUT_MS);
  if (groups.state === "unavailable") throw new Error("No list of groups");
  const history = await loadHistory(
    await onlyXlm(groups.ids),
    wanted,
    (event) => isOwnMoney(event, address),
  );
  const titles = await readTitles([
    ...new Set(history.events.map((event) => event.collectionId)),
  ]);
  return { ...history, titles };
}

/**
 * Anyone can make a group with a worthless token of their own and pay it to
 * somebody. Shown here, it would look like they had received XLM.
 */
async function onlyXlm(groupIds: number[]): Promise<number[]> {
  const records = await readStorage(
    config.contractId,
    groupIds.map((id) => storageKey("Group", xdr.ScVal.scvU32(id))),
  );
  return groupIds.filter((_, index) => {
    const record = records[index];
    return record && (scValToNative(record) as Group).token === xlmContractId;
  });
}

async function readTitles(ids: number[]): Promise<Map<number, string>> {
  const records = await readStorage(
    config.contractId,
    ids.map((id) => storageKey("Collection", xdr.ScVal.scvU32(id))),
  );
  return new Map(
    records.flatMap((record, index) =>
      record
        ? [[ids[index]!, (scValToNative(record) as Collection).title]]
        : [],
    ),
  );
}
