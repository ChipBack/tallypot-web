import type { StoredCredential } from "smart-account-kit";
import { xdr } from "@stellar/stellar-sdk";
import { UserError } from "../errors";
import { assertRelayReachable } from "../relay";
import { rpcServer, xlmContractId } from "../stellar";
import { loadKit } from "./kit";

const NOT_READY =
  "Your passkey is saved, but your wallet is not ready yet. Try again to finish setting it up.";

/** Kit errors that mean it could not match the passkey to a wallet it trusts. */
const UNCONFIRMED_WALLET = new Set([
  "IndexerError",
  "WalletAmbiguousError",
  "WalletOwnershipError",
  "WalletProvenanceError",
]);

export function isPasskeySupported(): boolean {
  return typeof window.PublicKeyCredential === "function";
}

/** Reopens the wallet from the last visit, without a passkey prompt. */
export async function restoreWallet(): Promise<string | undefined> {
  const { kit } = await loadKit();
  return (await kit.connectWallet())?.contractId;
}

/**
 * Makes a passkey and a wallet for it, and returns the wallet's address. If an
 * earlier try saved a passkey but no wallet, it finishes that one instead.
 */
export async function createWallet(): Promise<string> {
  await assertRelayReachable();
  const { kit } = await loadKit();
  // The kit also marks a working wallet "pending" when it cannot be reached.
  const unfinished = (await kit.credentials.getPending()).find(
    (credential) => !credential.creationTransactionHash,
  );
  return unfinished ? finishWallet(unfinished) : startWallet();
}

export async function signIn(): Promise<string> {
  const { kit } = await loadKit();
  try {
    const wallet = await kit.connectWallet({ prompt: true });
    if (wallet) return wallet.contractId;
  } catch (error) {
    if (!(error instanceof Error && UNCONFIRMED_WALLET.has(error.name))) {
      throw error;
    }
  }
  throw new UserError(
    "Your passkey works, but we could not confirm which wallet it opens. For now, a wallet may only open in the browser where you created it.",
  );
}

export async function signOut(): Promise<void> {
  const { kit } = await loadKit();
  await kit.disconnect();
}

/** Adds free test XLM. Its sender is a temporary account that pays the fee. */
export async function addTestMoney(): Promise<void> {
  const { kit } = await loadKit();
  const result = await kit.fundWallet(xlmContractId);
  if (!result.success) {
    throw new UserError(
      "We could not confirm the test money. Check your balance in a minute, then try again.",
    );
  }
}

async function startWallet(): Promise<string> {
  const { kit } = await loadKit();
  const { contractId, submitResult } = await kit.createWallet(
    "ChipBack",
    "ChipBack wallet",
    {
      autoSubmit: true,
      // Lets people sign in later without typing a name first.
      authenticatorSelection: { residentKey: "required" },
    },
  );
  if (!submitResult?.success) throw new UserError(NOT_READY);
  return contractId;
}

async function finishWallet(credential: StoredCredential): Promise<string> {
  const { kit, storage } = await loadKit();
  const { credentialId, contractId } = credential;

  const hash = credential.deploymentTransactionHash;
  const sent = hash ? await rpcServer.getTransaction(hash) : undefined;
  if (sent?.status === "SUCCESS") {
    await storage.update(credentialId, {
      deploymentStatus: "deployed",
      deploymentError: undefined,
      creationTransactionHash: hash,
      creationLedger: sent.ledger,
    });
  } else if (await contractExists(contractId)) {
    // It was created, but the reply was lost, so the kit cannot verify it.
    // Nobody has seen its address, so it is empty and safe to leave behind.
    await storage.delete(credentialId);
    return startWallet();
  } else {
    // Safe to repeat: the address comes from the passkey, so it can only ever
    // be created once.
    const { submitResult } = await kit.credentials.deploy(credentialId, {
      autoSubmit: true,
    });
    if (!submitResult?.success) throw new UserError(NOT_READY);
  }

  const wallet = await kit.connectWallet({ credentialId });
  if (!wallet) throw new UserError(NOT_READY);
  return wallet.contractId;
}

async function contractExists(contractId: string): Promise<boolean> {
  try {
    await rpcServer.getContractData(
      contractId,
      xdr.ScVal.scvLedgerKeyContractInstance(),
    );
    return true;
  } catch (error) {
    if ((error as { code?: unknown }).code === 404) return false;
    throw error;
  }
}
