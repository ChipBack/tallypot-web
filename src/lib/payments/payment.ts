import { rpc } from "@stellar/stellar-sdk";
import {
  contractErrorCode,
  contractErrorMessage,
  contractErrorName,
} from "../contract-errors";
import { UserError } from "../errors";
import { assertRelayReachable, relayedHash, relayRefusal } from "../relay";
import { chipback, rpcServer } from "../stellar";
import { loadKit } from "../wallet/kit";
import { type PaymentOutcome, settlePayment } from "./settlement";

/** How long the signature is valid: about 5 minutes. */
const SIGNATURE_LEDGERS = 60;
const CHECK_INTERVAL_MS = 2_000;
const RELAY_TIMEOUT_MS = 60_000;

/**
 * The token contract's "balance is not sufficient" error. The contract's own
 * error 10 is TooLong, which `pay` never returns.
 */
const TOKEN_BALANCE_ERROR = 10;

export type PaymentStage =
  | "connecting"
  | "confirming"
  | "sending"
  | "checking";

export type PaymentCheck =
  | { status: "ready" }
  | { status: "paid" }
  | { status: "refused"; reason: string };

/** Asks the contract whether this member could pay now. Sends nothing. */
export async function checkPayment(
  member: string,
  collectionId: number,
): Promise<PaymentCheck> {
  return (await preparePayment(member, collectionId)).check;
}

/** Pays once with the member's passkey. The relay pays the network fee. */
export async function pay(
  member: string,
  collectionId: number,
  onStage: (stage: PaymentStage) => void,
  signal: AbortSignal,
): Promise<PaymentOutcome> {
  onStage("connecting");
  const { check, transaction } = await preparePayment(member, collectionId);
  if (check.status === "paid") return { status: "paid" };
  if (check.status === "refused") throw new UserError(check.reason);
  await assertRelayReachable();
  const { kit } = await loadKit();

  onStage("confirming");
  const { sequence } = await rpcServer.getLatestLedger();
  const expiresAtLedger = sequence + SIGNATURE_LEDGERS;
  const signed = await kit.sign(transaction, { expiration: expiresAtLedger });
  const operation = signed.built?.operations[0];
  if (operation?.type !== "invokeHostFunction" || !kit.relayer) {
    throw new Error("The signed payment is not a contract call");
  }

  onStage("sending");
  const response = await kit.relayer.send(
    operation.func.toXdr("base64"),
    (operation.auth ?? []).map((entry) => entry.toXdr("base64")),
    { timeout: RELAY_TIMEOUT_MS },
  );
  const refusal = relayRefusal(response);
  if (refusal) throw new UserError(refusal);

  onStage("checking");
  return settlePayment(
    { hash: relayedHash(response), expiresAtLedger },
    {
      transactionStatus: async (hash) =>
        (await rpcServer.getTransaction(hash)).status,
      latestLedger: async () => (await rpcServer.getLatestLedger()).sequence,
      hasPaid: async () =>
        (await checkPayment(member, collectionId)).status === "paid",
    },
    () => new Promise((resolve) => setTimeout(resolve, CHECK_INTERVAL_MS)),
    signal,
  );
}

async function preparePayment(member: string, collectionId: number) {
  const transaction = await chipback.pay({
    member,
    collection_id: collectionId,
  });
  return { transaction, check: readCheck(transaction.simulation) };
}

function readCheck(
  simulation: rpc.Api.SimulateTransactionResponse | undefined,
): PaymentCheck {
  if (!simulation) throw new Error("The payment was not simulated");
  if (!rpc.Api.isSimulationError(simulation)) return { status: "ready" };

  const code = contractErrorCode(simulation.error);
  if (code === undefined) throw new Error(simulation.error);
  if (contractErrorName(code) === "AlreadyPaid") return { status: "paid" };
  return {
    status: "refused",
    reason:
      code === TOKEN_BALANCE_ERROR
        ? "You do not have enough test money for this payment. Get some from your wallet page."
        : contractErrorMessage(code),
  };
}
