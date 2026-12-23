import { Address, scValToNative, xdr } from "@stellar/stellar-sdk";
import { config } from "./config";
import { rpcServer } from "./stellar";

/** The most records one request can return. */
const BATCH = 200;

/** How far back a list goes that the contract cannot give us itself. */
export const NEWEST_RECORDS = 1_000;

/**
 * Reads records straight from a contract's storage. Returns them in the order
 * of `keys`, with undefined for a missing one.
 */
export async function readStorage(
  contractId: string,
  keys: xdr.ScVal[],
): Promise<(xdr.ScVal | undefined)[]> {
  const contract = Address.fromString(contractId).toScAddress();
  const ledgerKeys = keys.map((key) =>
    xdr.LedgerKey.contractData(
      new xdr.LedgerKeyContractData({
        contract,
        key,
        durability: xdr.ContractDataDurability.persistent,
      }),
    ),
  );
  const requests = [];
  for (let start = 0; start < ledgerKeys.length; start += BATCH) {
    requests.push(
      rpcServer.getLedgerEntries(...ledgerKeys.slice(start, start + BATCH)),
    );
  }
  const answers = await Promise.all(requests);
  const values = new Map(
    answers.flatMap(({ entries }) => entries).flatMap(({ val }) =>
      val.type === "contractData"
        ? [[val.contractData.key.toXdr("base64"), val.contractData.val]]
        : [],
    ),
  );
  return keys.map((key) => values.get(key.toXdr("base64")));
}

/**
 * The IDs of the newest records of one kind, newest first, and whether that is
 * all of them. The contract numbers each kind in one sequence for everybody, and
 * keeps the next number in `counter`.
 */
export async function newestIds(
  counter: "NextGroupId" | "NextCollectionId" | "NextPayoutId",
): Promise<{ ids: number[]; hasAll: boolean }> {
  const [contract] = await readStorage(config.contractId, [
    xdr.ScVal.scvLedgerKeyContractInstance(),
  ]);
  if (contract?.type !== "scvContractInstance") {
    throw new Error("The contract is missing");
  }
  const key = storageKey(counter).toXdr("base64");
  const entry = contract.instance.storage?.find(
    (candidate) => candidate.key.toXdr("base64") === key,
  );
  // The contract writes the number with the first record.
  const next = entry ? (scValToNative(entry.val) as number) : 0;
  const length = Math.min(next, NEWEST_RECORDS);
  return {
    ids: Array.from({ length }, (_, index) => next - 1 - index),
    hasAll: length === next,
  };
}

export async function contractExists(contractId: string): Promise<boolean> {
  const [contract] = await readStorage(contractId, [
    xdr.ScVal.scvLedgerKeyContractInstance(),
  ]);
  return contract !== undefined;
}

/** A key of the ChipBack contract: a name in `DataKey` and its values. */
export function storageKey(name: string, ...values: xdr.ScVal[]): xdr.ScVal {
  return xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(name), ...values]);
}
