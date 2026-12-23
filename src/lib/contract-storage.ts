import { Address, xdr } from "@stellar/stellar-sdk";
import { rpcServer } from "./stellar";

/**
 * Reads records straight from a contract's storage, up to 200 in one request.
 * Returns them in the order of `keys`, with undefined for a missing one.
 */
export async function readStorage(
  contractId: string,
  keys: xdr.ScVal[],
): Promise<(xdr.ScVal | undefined)[]> {
  const contract = Address.fromString(contractId).toScAddress();
  const { entries } = await rpcServer.getLedgerEntries(
    ...keys.map((key) =>
      xdr.LedgerKey.contractData(
        new xdr.LedgerKeyContractData({
          contract,
          key,
          durability: xdr.ContractDataDurability.persistent,
        }),
      ),
    ),
  );
  const values = new Map(
    entries.flatMap(({ val }) =>
      val.type === "contractData"
        ? [[val.contractData.key.toXdr("base64"), val.contractData.val]]
        : [],
    ),
  );
  return keys.map((key) => values.get(key.toXdr("base64")));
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
