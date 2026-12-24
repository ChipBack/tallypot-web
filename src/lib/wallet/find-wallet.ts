import { Address, hash, Keypair, StrKey, xdr } from "@stellar/stellar-sdk";
import type { IndexerClient, StoredCredential } from "smart-account-kit";
import { config } from "../config";
import { rpcServer } from "../stellar";

type WalletIndex = Pick<IndexerClient, "lookupByCredentialId">;

/** How a wallet was created. */
type Birth = Required<
  Pick<
    StoredCredential,
    "birthWasmHash" | "creationTransactionHash" | "creationLedger"
  >
>;

/** Smart Account Kit creates every wallet from this account. Its seed is public. */
const KIT_DEPLOYER = Keypair.fromRawEd25519Seed(
  hash(new TextEncoder().encode("openzeppelin-smart-account-kit")),
).publicKey();

/**
 * Finds the wallet that a passkey created, for a browser that has never seen it.
 *
 * Smart Account Kit can ask a public index itself, but it refuses every answer while
 * the index reports a problem with any wallet, and testnet's always does. Nothing here
 * has to be trusted. Without a saved `birthConstructorArgsHash`, the kit checks the
 * creation transaction, the wallet's current signer and a new passkey signature on the
 * network, and refuses the wallet if one of them does not match.
 */
export async function findWallet(
  credentialId: string,
  index: WalletIndex | null,
): Promise<StoredCredential | null> {
  const id = fromBase64Url(credentialId);
  const contractId = walletAddress(id);
  const birth =
    (await askNetwork(contractId).catch(() => undefined)) ??
    (index && (await askIndex(index, id, contractId)));
  if (!birth) return null;

  const found: Omit<StoredCredential, "publicKey"> = {
    credentialId,
    contractId,
    createdAt: Date.now(),
    ...birth,
  };
  // The kit reads a missing public key from the creation transaction.
  return found as StoredCredential;
}

/** A wallet's address comes from the ID of the passkey that created it. */
export function walletAddress(credentialId: Uint8Array): string {
  const preimage = xdr.HashIdPreimage.envelopeTypeContractId(
    new xdr.HashIdPreimageContractId({
      networkId: hash(new TextEncoder().encode(config.networkPassphrase)),
      contractIdPreimage: xdr.ContractIdPreimage.contractIdPreimageFromAddress(
        new xdr.ContractIdPreimageFromAddress({
          address: Address.fromString(KIT_DEPLOYER).toScAddress(),
          salt: hash(credentialId),
        }),
      ),
    }),
  );
  return StrKey.encodeContract(hash(preimage.toXdr()));
}

/**
 * Our wallets never change after they are created, so the ledger of the last change is
 * the one to look in. The network keeps its events for about 7 days.
 */
async function askNetwork(contractId: string): Promise<Birth | undefined> {
  const { lastModifiedLedgerSeq: ledger } = await rpcServer.getContractData(
    contractId,
    xdr.ScVal.scvLedgerKeyContractInstance(),
  );
  if (!ledger) return undefined;
  const { events } = await rpcServer.getEvents({
    startLedger: ledger,
    endLedger: ledger + 1,
    filters: [{ type: "contract", contractIds: [contractId] }],
    limit: 1,
  });
  return (
    events[0] && {
      birthWasmHash: config.accountWasmHash,
      creationTransactionHash: events[0].txHash,
      creationLedger: ledger,
    }
  );
}

/** Knows old wallets, but can miss new ones for hours. */
async function askIndex(
  index: WalletIndex,
  credentialId: Uint8Array,
  contractId: string,
): Promise<Birth | undefined> {
  const { contracts } = await index.lookupByCredentialId(toHex(credentialId));
  // Anyone can add this passkey's ID to a wallet of their own.
  const wallet = contracts.find(({ contract_id }) => contract_id === contractId);
  if (
    !wallet?.birth_wasm_hash ||
    !wallet.creation_transaction_hash ||
    !wallet.creation_ledger
  ) {
    return undefined;
  }
  return {
    birthWasmHash: wallet.birth_wasm_hash,
    creationTransactionHash: wallet.creation_transaction_hash,
    creationLedger: Number(wallet.creation_ledger),
  };
}

function fromBase64Url(text: string): Uint8Array {
  const bytes = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(bytes, (byte) => byte.charCodeAt(0));
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
