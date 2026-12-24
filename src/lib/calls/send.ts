import { rpc, type xdr } from "@stellar/stellar-sdk";
import type { AssembledTransaction } from "@stellar/stellar-sdk/contract";
import { contractErrorCode, contractErrorMessage } from "../contract-errors";
import { UserError } from "../errors";
import { retry } from "../reads";
import { assertRelayReachable, relayedHash, relayRefusal } from "../relay";
import { rpcServer } from "../stellar";
import { loadKit } from "../wallet/kit";
import {
  type CallOutcome,
  LEDGER_MARGIN,
  type SentCall,
  settleCall,
} from "./settlement";
import { isSignatureUsed, signatureRecord } from "./signature";
import {
  findUnsettled,
  forgetUnsettled,
  keepUnsettled,
  type UnsettledCall,
} from "./unsettled";

/**
 * How long a signature is valid: about 2.5 minutes. The passkey prompt can take one,
 * and the backend up to 40 seconds: 10 to check the call and 30 to send it. If it is
 * too short, the network refuses the call and nothing moves.
 */
const SIGNED_LEDGERS = 30;
/**
 * A call that nobody signs has no such limit, so this is only how long we look: about
 * 5 minutes. Trying again is safe, because the contract does these only once.
 */
const UNSIGNED_LEDGERS = 60;
/** A little more than on testnet, so we rarely promise an answer too early. */
const LEDGER_MS = 5_500;

const CHECK_INTERVAL_MS = 2_000;
const RELAY_TIMEOUT_MS = 60_000;
/** The relay usually replies sooner. After this we also look for ourselves. */
const REPLY_PATIENCE_MS = 15_000;
/** When to stop saying "wait" and say that we do not know yet. */
const UNSURE_AFTER_MS = 25_000;
/** Sooner for a call from before, because that has taken long already. */
const EARLIER_UNSURE_AFTER_MS = 3_000;

export type CallStage =
  | "connecting"
  | "confirming"
  | "sending"
  | "checking"
  | "unsure";

/** What to tell someone when the result takes long. */
export interface Unsure {
  /** About when we will know, in milliseconds. */
  knownBy: number;
  /** Set when a call from before is in the way, and the new one was not sent. */
  earlier?: { what?: string };
}

export interface CallProgress {
  /** `unsure` comes with the stage of that name. The person may leave then. */
  onStage: (stage: CallStage, unsure?: Unsure) => void;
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
  /**
   * While a signed call is not settled, the same one is not sent again. That is
   * enough where the contract refuses a second one. Other calls also have to wait
   * for the ones with the same `key`, and `what` tells people which one it was.
   */
  once?: { key: string; what: string };
}

/**
 * Sends a contract call once through the relay, which pays the network fee, and
 * then only reads until the result is certain. If one from before is not settled
 * yet, it sends nothing and settles that one.
 */
export async function sendCall(
  { prepare, explain = contractErrorMessage, hasHappened, once }: ContractCall,
  progress: CallProgress,
): Promise<CallOutcome> {
  const { onStage } = progress;
  onStage("connecting");
  const transaction = await retry(prepare);
  const key = once?.key ?? readOperation(transaction).func.toXdr("base64");
  const earlier = hasHappened ? undefined : findUnsettled(key);
  if (earlier) return settleEarlier(key, earlier, progress);
  const code = simulationErrorCode(transaction);
  if (code !== undefined) throw new UserError(explain(code));
  await assertRelayReachable();
  const { kit } = await loadKit();
  if (!kit.relayer) throw new Error("The wallet kit has no relay");

  const { sequence } = await retry(() => rpcServer.getLatestLedger());
  const ledgers = hasHappened ? UNSIGNED_LEDGERS : SIGNED_LEDGERS;
  const expiresAtLedger = sequence + ledgers;
  const knownBy = Date.now() + (ledgers + LEDGER_MARGIN + 1) * LEDGER_MS;
  let ready = transaction;
  if (!hasHappened) {
    onStage("confirming");
    ready = await kit.sign(transaction, { expiration: expiresAtLedger });
  }
  const { func, auth } = readOperation(ready);
  if (auth.length !== (hasHappened ? 0 : 1)) {
    throw new Error(`The call has ${auth.length} signatures`);
  }

  const signature = auth[0] && signatureRecord(auth[0]);
  if (signature) {
    // Another tab can have sent one during the passkey prompt.
    const other = findUnsettled(key);
    if (other) return settleEarlier(key, other, progress);
    const what = once?.what;
    keepUnsettled(key, { signature, expiresAtLedger, knownBy, what });
  }
  const forget = () => signature && forgetUnsettled(key, signature);

  onStage("sending");
  const sent: SentCall = { expiresAtLedger };
  let refusal: string | undefined;
  let replied = false;
  const reply = kit.relayer
    .send(
      func.toXdr("base64"),
      auth.map((entry) => entry.toXdr("base64")),
      { timeout: RELAY_TIMEOUT_MS },
    )
    .then((response) => {
      replied = true;
      sent.hash = relayedHash(response);
      refusal = relayRefusal(response);
      if (refusal) forget();
    });

  const outcome = await sayWhenUnsure(
    { knownBy },
    UNSURE_AFTER_MS,
    progress,
    async () => {
      await Promise.race([reply, pause(REPLY_PATIENCE_MS)]);
      onStage("checking");
      return settle(
        sent,
        hasHappened ?? (() => isSignatureUsed(signature!)),
        async () => {
          // Only after a look at the network. If the browser repeated the request,
          // the relay refuses the second copy of a call that went through.
          if (refusal) throw new UserError(refusal);
          await Promise.race(
            replied
              ? [pause(CHECK_INTERVAL_MS)]
              : [reply, pause(CHECK_INTERVAL_MS)],
          );
        },
        progress,
      );
    },
  );
  forget();
  return outcome;
}

/** Finds out how a call from before ended. The person decides what to do then. */
async function settleEarlier(
  key: string,
  { signature, expiresAtLedger, knownBy, what }: UnsettledCall,
  progress: CallProgress,
): Promise<CallOutcome> {
  progress.onStage("checking");
  const earlier = { what };
  const outcome = await sayWhenUnsure(
    { knownBy, earlier },
    EARLIER_UNSURE_AFTER_MS,
    progress,
    () =>
      settle(
        { expiresAtLedger },
        () => isSignatureUsed(signature),
        () => pause(CHECK_INTERVAL_MS),
        progress,
      ),
  );
  forgetUnsettled(key, signature);
  return { ...outcome, earlier };
}

function settle(
  sent: SentCall,
  hasHappened: () => Promise<boolean>,
  wait: () => Promise<void>,
  { signal }: CallProgress,
): Promise<CallOutcome> {
  return settleCall(
    sent,
    {
      transactionStatus: async (hash) =>
        (await rpcServer.getTransaction(hash)).status,
      latestLedger: async () => (await rpcServer.getLatestLedger()).sequence,
      hasHappened,
    },
    wait,
    signal,
  );
}

/** Tells the person that we do not know yet, if `work` takes longer than this. */
async function sayWhenUnsure<T>(
  unsure: Unsure,
  afterMs: number,
  { onStage }: CallProgress,
  work: () => Promise<T>,
): Promise<T> {
  const timer = setTimeout(() => onStage("unsure", unsure), afterMs);
  try {
    return await work();
  } finally {
    clearTimeout(timer);
  }
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
