import { rpc } from "@stellar/stellar-sdk";
import type { Collection, CollectionStatus } from "./contract/types";
import { contractErrorCode, contractErrorMessage } from "./contract-errors";
import { UserError } from "./errors";
import { chipback, xlmContractId } from "./stellar";

const MAX_ID = 2 ** 32 - 1;

export interface CollectionDetails extends Collection {
  groupName: string;
  status: CollectionStatus["tag"];
}

/** Reads a collection number from a link or a form. */
export function parseCollectionId(text: string): number | undefined {
  if (!/^\d{1,10}$/.test(text.trim())) return undefined;
  const id = Number(text);
  return id <= MAX_ID ? id : undefined;
}

export async function getCollection(id: number): Promise<CollectionDetails> {
  const { collection, status } = readResult(
    await chipback.get_collection({ collection_id: id }),
  );
  const group = readResult(
    await chipback.get_group({ group_id: collection.group_id }),
  );
  // The contract accepts any token, so an amount could be in something else.
  if (group.token !== xlmContractId) {
    throw new UserError(
      "This collection does not use XLM, so ChipBack cannot show it safely.",
    );
  }
  return { ...collection, groupName: group.name, status: status.tag };
}

interface ReadCall<T> {
  simulation?: rpc.Api.SimulateTransactionResponse;
  result: { unwrap(): T };
}

function readResult<T>({ simulation, result }: ReadCall<T>): T {
  if (simulation && rpc.Api.isSimulationError(simulation)) {
    const code = contractErrorCode(simulation.error);
    if (code !== undefined) throw new UserError(contractErrorMessage(code));
  }
  return result.unwrap();
}
