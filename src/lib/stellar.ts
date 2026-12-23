import { Asset, rpc } from "@stellar/stellar-sdk";
import { config } from "./config";
import { Client } from "./contract/client";

export const rpcServer = new rpc.Server(config.rpcUrl);

export const chipback = new Client({
  contractId: config.contractId,
  networkPassphrase: config.networkPassphrase,
  rpcUrl: config.rpcUrl,
});

const xlm = Asset.native();

/** The contract address of XLM, the only money ChipBack uses. */
export const xlmContractId = xlm.contractId(config.networkPassphrase);

/** A wallet's balance in stroops. A wallet that never held XLM has 0. */
export async function getBalance(address: string): Promise<bigint> {
  const { balanceEntry } = await rpcServer.getAssetBalance(
    address,
    xlm,
    config.networkPassphrase,
  );
  return BigInt(balanceEntry?.amount ?? 0);
}
