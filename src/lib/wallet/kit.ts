import type { IndexedDBStorage, SmartAccountKit } from "smart-account-kit";
import { config } from "../config";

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
  const [{ SmartAccountKit }, { WalletStorage }] = await Promise.all([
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
  return { kit, storage };
}
