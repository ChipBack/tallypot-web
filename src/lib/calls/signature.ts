import { xdr } from "@stellar/stellar-sdk";
import { rpcServer } from "../stellar";

/**
 * Whether the network has used this signature. Each one carries a one-time
 * number that the network records when the signed call takes effect, and only
 * then. So this proves what happened even if the relay's reply was lost.
 */
export async function isSignatureUsed(
  entry: xdr.SorobanAuthorizationEntry,
): Promise<boolean> {
  const { address, nonce } = credentialsOf(entry);
  const record = xdr.LedgerKey.contractData(
    new xdr.LedgerKeyContractData({
      contract: address,
      key: xdr.ScVal.scvLedgerKeyNonce(new xdr.ScNonceKey({ nonce })),
      durability: xdr.ContractDataDurability.temporary,
    }),
  );
  const { entries } = await rpcServer.getLedgerEntries(record);
  return entries.length > 0;
}

function credentialsOf({ credentials }: xdr.SorobanAuthorizationEntry) {
  switch (credentials.type) {
    case "sorobanCredentialsAddress":
      return credentials.address;
    case "sorobanCredentialsAddressV2":
      return credentials.addressV2;
    default:
      throw new Error(`Unexpected signature type ${credentials.type}`);
  }
}
