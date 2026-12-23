// What the browser check does and reads outside the browser: the Stellar CLI,
// RPC and Horizon.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  Asset,
  FeeBumpTransaction,
  Horizon,
  rpc,
  TransactionBuilder,
} from "@stellar/stellar-sdk";

const {
  OFFICER,
  NEXT_PUBLIC_CONTRACT_ID: contractId,
  NEXT_PUBLIC_RPC_URL: rpcUrl,
  NEXT_PUBLIC_NETWORK_PASSPHRASE: networkPassphrase,
} = process.env;
if (!OFFICER || !contractId || !rpcUrl || !networkPassphrase) {
  throw new Error("Set OFFICER and the values in .env.example");
}

const server = new rpc.Server(rpcUrl);
const horizon = new Horizon.Server("https://horizon-testnet.stellar.org");
const xlm = Asset.native();

function stellar(...args: string[]): string {
  return execFileSync("stellar", args, {
    encoding: "utf8",
    stdio: "pipe", // Puts the CLI's own messages in the error if it fails.
  }).trim();
}

/** The CLI identity's address. */
export const officer = stellar("keys", "address", OFFICER);
export const xlmContractId = xlm.contractId(networkPassphrase);

/** Calls the contract as the CLI identity and returns its answer. */
export function callContract<T>(
  name: string,
  args: Record<string, unknown>,
): T {
  const output = stellar(
    ...["contract", "invoke", "--network", "testnet"],
    ...["--source", OFFICER!, "--id", contractId!, "--", name],
    ...Object.entries(args).flatMap(([key, value]) => [
      `--${key}`,
      typeof value === "string" ? value : JSON.stringify(value),
    ]),
  );
  return (output ? JSON.parse(output) : undefined) as T;
}

export async function balanceOf(address: string): Promise<bigint> {
  if (address.startsWith("G")) {
    return (await retry(() => server.getAccountEntry(address))).balance;
  }
  const { balanceEntry } = await retry(() =>
    server.getAssetBalance(address, xlm, networkPassphrase),
  );
  return BigInt(balanceEntry?.amount ?? 0);
}

/** Checks on Horizon that a transaction worked, and returns who paid its fee. */
export async function confirmTransaction(hash: string): Promise<string> {
  const record = await retry(() =>
    horizon.transactions().transaction(hash).call(),
  );
  assert(record.successful, `Transaction ${hash} failed`);
  const transaction = TransactionBuilder.fromXdr(
    record.envelope_xdr,
    networkPassphrase!,
  );
  return transaction instanceof FeeBumpTransaction
    ? transaction.feeSource
    : transaction.source;
}

/** Repeats a read, because servers can be offline or a few seconds behind. */
async function retry<T>(read: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await read();
    } catch (error) {
      if (attempt === 10) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
  }
}
