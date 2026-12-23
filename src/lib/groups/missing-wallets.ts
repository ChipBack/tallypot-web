import { StrKey } from "@stellar/stellar-sdk";
import { contractExists } from "../contract-storage";

export const NO_WALLET =
  "There is no wallet at that address yet. Check that it was copied in full.";

/**
 * Which of these addresses have no wallet. Nobody could sign with one, so an
 * officer like that could lock the group's money.
 */
export async function findMissingWallets(
  addresses: string[],
): Promise<Set<string>> {
  const wallets = addresses.filter((it) => StrKey.isValidContract(it));
  const exist = await Promise.all(wallets.map(contractExists));
  return new Set(wallets.filter((_, index) => !exist[index]));
}
