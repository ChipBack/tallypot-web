import { Address, xdr } from "@stellar/stellar-sdk";
import { config } from "../config";
import { readStorage, storageKey } from "../contract-storage";

/** For each (group, address) pair, whether that address is a member. */
export async function areMembers(
  pairs: [groupId: number, address: string][],
): Promise<boolean[]> {
  const records = await readStorage(
    config.contractId,
    pairs.map(([groupId, address]) =>
      storageKey(
        "Member",
        xdr.ScVal.scvU32(groupId),
        Address.fromString(address).toScVal(),
      ),
    ),
  );
  return records.map((record) => record !== undefined);
}

/** Which of these addresses are already members of the group. */
export async function findMembers(
  groupId: number,
  addresses: string[],
): Promise<Set<string>> {
  const found = await areMembers(addresses.map((who) => [groupId, who]));
  return new Set(addresses.filter((_, index) => found[index]));
}
