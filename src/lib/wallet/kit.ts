import type { IndexedDBStorage, SmartAccountKit } from "smart-account-kit";
import { config } from "../config";

const RELAY_TIMEOUT_MS = 60_000;

interface PasskeyKit {
  kit: SmartAccountKit;
  storage: IndexedDBStorage;
}

let loading: Promise<PasskeyKit> | undefined;

/** Loads Smart Account Kit once, on first use. Call it in the browser only. */
export function loadKit(): Promise<PasskeyKit> {
  loading ??= createKit().catch((error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

async function createKit(): Promise<PasskeyKit> {
  const [{ RelayerClient, SmartAccountKit }, { WalletStorage }] = await Promise.all([
    import("smart-account-kit"),
    import("./wallet-storage"),
  ]);
  const storage = new WalletStorage();
  const kit = new SmartAccountKit({
    rpcUrl: config.rpcUrl,
    networkPassphrase: config.networkPassphrase,
    accountWasmHash: config.accountWasmHash,
    webauthnVerifierAddress: config.passkeyVerifierId,
    relayerUrl: config.relayUrl || undefined,
    rpName: "ChipBack",
    storage,
  });
  if (kit.relayer) {
    // The kit would wait 6 minutes for a reply when it creates a wallet. Trying
    // again is safe: a passkey can only ever create one wallet.
    const relayer = new RelayerClient(config.relayUrl, RELAY_TIMEOUT_MS);
    Object.assign(kit, { relayer });
  }
  return { kit, storage };
}
