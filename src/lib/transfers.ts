import {
  Address,
  Keypair,
  nativeToScVal,
  Operation,
  StrKey,
  xdr,
} from "@stellar/stellar-sdk";
import { AssembledTransaction } from "@stellar/stellar-sdk/contract";
import { addressProblem, shortAddress } from "./address";
import type { ContractCall } from "./calls/send";
import { config } from "./config";
import { contractExists } from "./contract-storage";
import { tokenErrorMessage } from "./contract-errors";
import { formatXlm, readAmount } from "./money";
import { rpcServer, xlmContractId } from "./stellar";

/** Stellar refuses to open an account with less than 1 XLM. */
const NEW_ACCOUNT_MINIMUM = 10_000_000n;

/**
 * Sends XLM from the wallet that signs it. Nothing stops the same transfer from
 * happening twice, so each one waits until the one before it is settled.
 */
export function transferXlm(
  from: string,
  to: string,
  amount: bigint,
): ContractCall {
  return {
    prepare: () =>
      AssembledTransaction.buildWithOp(
        Operation.invokeContractFunction({
          contract: xlmContractId,
          function: "transfer",
          args: [
            Address.fromString(from).toScVal(),
            Address.fromString(to).toScVal(),
            nativeToScVal(amount, { type: "i128" }),
          ],
        }),
        {
          contractId: xlmContractId,
          networkPassphrase: config.networkPassphrase,
          rpcUrl: config.rpcUrl,
          method: "transfer",
          parseResultXdr: () => undefined,
        },
      ),
    explain: tokenErrorMessage,
    once: {
      key: `send ${from}`,
      what: `${formatXlm(amount)} XLM to ${shortAddress(to)}`,
    },
  };
}

export interface TransferProblems {
  address?: string;
  amount?: string;
}

/** Checks who gets money and how much, as typed into a form. */
export async function readTransfer(
  form: FormData,
  available: bigint,
): Promise<
  { address: string; amount: bigint } | { problems: TransferProblems }
> {
  const address = String(form.get("address")).trim();
  const amount = readAmount(String(form.get("amount")), available);
  const problems: TransferProblems = {
    address: addressProblem(address),
    amount: "problem" in amount ? amount.problem : undefined,
  };
  if (problems.address || "problem" in amount) return { problems };

  const problem = await recipientProblem(address, amount.amount);
  if (problem) return { problems: { address: problem } };
  return { address, amount: amount.amount };
}

/** Why an address could not receive this amount, or undefined if it could. */
async function recipientProblem(
  address: string,
  amount: bigint,
): Promise<string | undefined> {
  if (StrKey.isValidContract(address)) {
    return (await contractExists(address))
      ? undefined
      : "There is no wallet at that address yet. Check it, because money sent there could be lost.";
  }
  if (amount >= NEW_ACCOUNT_MINIMUM || (await accountExists(address))) {
    return undefined;
  }
  return `That address is new to Stellar. The first amount sent to it must be at least ${formatXlm(NEW_ACCOUNT_MINIMUM)} XLM.`;
}

async function accountExists(address: string): Promise<boolean> {
  const { entries } = await rpcServer.getLedgerEntries(
    xdr.LedgerKey.account(
      new xdr.LedgerKeyAccount({
        accountId: Keypair.fromPublicKey(address).xdrPublicKey(),
      }),
    ),
  );
  return entries.length > 0;
}
