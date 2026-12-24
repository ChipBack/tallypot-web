import { scValToNative, xdr } from "@stellar/stellar-sdk";
import { config } from "../config";
import { readStorage, storageKey } from "../contract-storage";
import type { Collection } from "../contract/types";
import { fetchWalletPage, type WalletEvent } from "./events";
import { type History, loadHistory } from "./history";

export interface MyHistory extends History<WalletEvent> {
  /** Collection titles by ID. */
  titles: Map<number, string>;
}

/** The newest money in and out of a wallet. */
export async function loadMyHistory(
  address: string,
  wanted: number,
): Promise<MyHistory> {
  const history = await loadHistory(
    (before) => fetchWalletPage(address, before),
    wanted,
  );
  const ids = history.events.flatMap(({ collectionId }) => collectionId ?? []);
  return { ...history, titles: await readTitles([...new Set(ids)]) };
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
