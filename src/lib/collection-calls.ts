import { type ContractCall, simulationErrorCode } from "./calls/send";
import { type CollectionDetails, readMembership } from "./collections";
import {
  contractErrorMessage,
  contractErrorName,
  tokenErrorMessage,
} from "./contract-errors";
import { getPayout } from "./payouts/payouts";
import { retry } from "./reads";
import { chipback } from "./stellar";

// Every call here names the person who signs it, except the ones that say
// otherwise.

/**
 * `pay` moves XLM out of the member's wallet, so 10 is the token's "not enough
 * money". In the ChipBack contract 10 is TooLong, which `pay` never returns.
 */
const TOKEN_BALANCE_ERROR = 10;

export function pay(member: string, collectionId: number): ContractCall {
  return {
    prepare: () => chipback.pay({ member, collection_id: collectionId }),
    explain: (code) =>
      code === TOKEN_BALANCE_ERROR
        ? tokenErrorMessage(code)
        : contractErrorMessage(code),
  };
}

/** Why this member cannot pay now, or an empty answer if they can. */
export async function checkPayment(
  member: string,
  collectionId: number,
): Promise<{ problem?: string }> {
  const { prepare, explain } = pay(member, collectionId);
  const code = simulationErrorCode(await retry(prepare));
  return code === undefined ? {} : { problem: explain!(code) };
}

export function chipBack(member: string, collectionId: number): ContractCall {
  return {
    prepare: () => chipback.chip_back({ member, collection_id: collectionId }),
  };
}

/** Nobody signs a refund, because the money can only go to the payer. */
export function refund(
  collection: CollectionDetails,
  member: string,
): ContractCall {
  return {
    prepare: () => chipback.refund({ collection_id: collection.id, member }),
    hasHappened: async () =>
      (await readMembership(collection, member)).payment?.refunded === true,
  };
}

export interface PayoutRequest {
  payee: string;
  amount: bigint;
  note: string;
}

export function requestPayout(
  officer: string,
  collectionId: number,
  request: PayoutRequest,
): ContractCall {
  return {
    prepare: () =>
      chipback.request_payout({
        officer,
        collection_id: collectionId,
        ...request,
      }),
  };
}

export function approvePayout(officer: string, payoutId: number): ContractCall {
  return {
    prepare: () => chipback.approve_payout({ officer, payout_id: payoutId }),
  };
}

/** The officer who asked signs this. */
export function cancelPayout(payoutId: number): ContractCall {
  return { prepare: () => chipback.cancel_payout({ payout_id: payoutId }) };
}

const EXECUTE_ERRORS = new Set([
  "PayoutNotFound",
  "PayoutNotApproved",
  "PayoutNotReady",
  "RequestExpired",
]);

/** Nobody signs this: two officers did, and only the payee can get the money. */
export function executePayout(payoutId: number): ContractCall {
  return {
    prepare: () => chipback.execute_payout({ payout_id: payoutId }),
    // Any other code comes from the token, when the payee cannot be paid.
    explain: (code) =>
      EXECUTE_ERRORS.has(contractErrorName(code) ?? "")
        ? contractErrorMessage(code)
        : tokenErrorMessage(code),
    hasHappened: async () => (await getPayout(payoutId)).status !== "Approved",
  };
}
