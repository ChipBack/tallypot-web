import {
  IndexedDBStorage,
  IndexerClient,
  type StoredCredential,
} from "smart-account-kit";
import { config } from "../config";
import { findWallet } from "./find-wallet";

/**
 * Remembers this browser's passkeys, and looks up the ones it has not seen. That lets a
 * wallet open on another device, or from the Home Screen of an iPhone, which shares
 * nothing with Safari but the passkey.
 */
export class WalletStorage extends IndexedDBStorage {
  private readonly index = IndexerClient.forNetwork(config.networkPassphrase);

  override async get(credentialId: string): Promise<StoredCredential | null> {
    const known = await super.get(credentialId);
    if (known) return known;
    try {
      return await findWallet(credentialId, this.index);
    } catch (error) {
      console.warn("Could not look up this passkey's wallet", error);
      return null;
    }
  }
}
