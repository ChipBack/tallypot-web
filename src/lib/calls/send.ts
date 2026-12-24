import { rpc, type xdr } from "@stellar/stellar-sdk";
import type { AssembledTransaction } from "@stellar/stellar-sdk/contract";
import { contractErrorCode, contractErrorMessage } from "../contract-errors";
import { UserError } from "../errors";
import { retry } from "../reads";
import { assertRelayReachable, relayedHash, relayRefusal } from "../relay";
import { rpcServer } from "../stellar";
import { loadKit } from "../wallet/kit";
import { type CallOutcome, settleCall } from "./settlement";
import { isSignatureUsed } from "./signature";

/** How long a signature is valid: about 5 minutes. */
export const CALL_LEDGERS = 60;
const CHECK_INTERVAL_MS = 2_000;
const RELAY_TIMEOUT_MS = 60_000;

export type CallStage = "connecting" | "confirming" | "sending" | "checking";

export interface CallProgress {
  onStage: (stage: CallStage) => void;
  /** Stops the checking, not the call: a sent call cannot be taken back. */
  signal: AbortSignal;
}

type Transaction = AssembledTransaction<unknown>;

export interface ContractCall {
  /** Builds the call and simulates it. Sends nothing. */
  prepare: () => Promise<Transaction>;
  /** Explains an error code. Needed when a token contract can raise it. */
  explain?: (code: number) => string;
  /**
   * Only for calls that nobody signs, such as a refund: whether the contract
   * shows that it has happened. It must stay true once it is.
   */
  hasHappened?: () => Promise<boolean>;
}

/**
 * Sends a contract call once through the relay, which pays the network fee, and
 * then only reads until the result is certain.
 */
export async function sendCall(
  { prepare, explain = contractErrorMessage, hasHappened }: ContractCall,
  { onStage, signal }: CallProgress,
): Promise<CallOutcome> {
  onStage("connecting");
  const transaction = await retry(prepare);
  const code = simulationErrorCode(transaction);
  if (code !== undefined) throw new UserError(explain(code));
  await assertRelayReachable();
  const { kit } = await loadKit();
  if (!kit.relayer) throw new Error("The wallet kit has no relay");

  const { sequence } = await retry(() => rpcServer.getLatestLedger());
  const expiresAtLedger = sequence + CALL_LEDGERS;
  let ready = transaction;
  if (!hasHappened) {
    onStage("confirming");
    ready = await kit.sign(transaction, { expiration: expiresAtLedger });
  }
  const { func, auth } = readOperation(ready);
  const [signature] = auth;
  if (auth.length !== (hasHappened ? 0 : 1)) {
    throw new Error(`The call has ${auth.length} signatures`);
  }

  onStage("sending");
  const response = await kit.relayer.send(
    func.toXdr("base64"),
    auth.map((entry) => entry.toXdr("base64")),
    { timeout: RELAY_TIMEOUT_MS },
  );
  const refusal = relayRefusal(response);
  if (refusal) throw new UserError(refusal);

  onStage("checking");
  return settleCall(
    { hash: relayedHash(response), expiresAtLedger },
    {
      transactionStatus: async (hash) =>
        (await rpcServer.getTransaction(hash)).status,
      latestLedger: async () => (await rpcServer.getLatestLedger()).sequence,
      hasHappened: hasHappened ?? (() => isSignatureUsed(signature!)),
    },
    () => new Promise((resolve) => setTimeout(resolve, CHECK_INTERVAL_MS)),
    signal,
  );
}

/** The contract error a call would give now, or undefined if it would work. */
export function simulationErrorCode({
  simulation,
}: Transaction): number | undefined {
  if (!simulation) throw new Error("The call was not simulated");
  if (!rpc.Api.isSimulationError(simulation)) return undefined;
  const code = contractErrorCode(simulation.error);
  if (code === undefined) throw new Error(simulation.error);
  return code;
}

/** The call itself, and its signatures if it has been signed. */
export function readOperation({ built }: Transaction): {
  func: xdr.HostFunction;
  auth: xdr.SorobanAuthorizationEntry[];
} {
  const operation = built?.operations[0];
  if (operation?.type !== "invokeHostFunction") {
    throw new Error("This is not a contract call");
  }
  return { func: operation.func, auth: operation.auth ?? [] };
}
