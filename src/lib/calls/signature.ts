import { xdr } from "@stellar/stellar-sdk";
import { rpcServer } from "../stellar";

/**
 * Where the network records that a signature was used. Each one carries a one-time
 * number that the network records when the signed call takes effect, and only then.
 */
export function signatureRecord(entry: xdr.SorobanAuthorizationEntry): string {
  const { address, nonce } = credentialsOf(entry);
  return xdr.LedgerKey.contractData(
    new xdr.LedgerKeyContractData({
      contract: address,
      key: xdr.ScVal.scvLedgerKeyNonce(new xdr.ScNonceKey({ nonce })),
      durability: xdr.ContractDataDurability.temporary,
    }),
  ).toXdr("base64");
}

/**
 * Whether the network has used the signature with this record. It proves what
 * happened even if the relay's reply was lost.
 */
export async function isSignatureUsed(record: string): Promise<boolean> {
  const { entries } = await rpcServer.getLedgerEntries(
    xdr.LedgerKey.fromXdr(record, "base64"),
  );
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
