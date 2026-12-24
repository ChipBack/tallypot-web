import { Error as ContractErrors } from "./contract/types";

/** Every error the contract can return, in plain words. */
const MESSAGES: Record<string, string> = {
  GroupNotFound: "We could not find that group.",
  CollectionNotFound: "We could not find that collection.",
  PayoutNotFound: "We could not find that payout.",
  ProposalNotFound: "We could not find that officer change.",
  NotOfficer: "Only an officer of this group can do that.",
  NotMember:
    "You are not a member of this group yet. Ask an officer to add your wallet address.",
  BadOfficerList: "A group needs 3 to 5 different officers.",
  BadAmount:
    "Check the amounts. They must be more than zero, and the target cannot be less than what each member pays.",
  BadDeadline: "Pick a deadline within the next 90 days.",
  TooLong: "That text is too long. Use a shorter one.",
  TooMany: "That is too many at once. Try 20 or fewer.",
  AlreadyPaid: "You have already paid into this collection.",
  CollectionClosed:
    "This collection is over, so nobody can pay into it or spend from it.",
  NotRefundable:
    "Refunds are only for collections that missed their target or have closed.",
  NotPaid: "This member has not paid into this collection.",
  AlreadyRefunded: "This payment has already been refunded.",
  NotFunded: "This collection has not reached its target yet.",
  InsufficientBalance: "The collection does not have that much money left.",
  BadPayee: "The money cannot be sent to that address.",
  PayoutNotPending: "This payout has already been approved or cancelled.",
  RequestExpired: "This request has expired. Make a new one.",
  ApproverNotAllowed:
    "A different officer must approve this. It cannot be the one who asked, or the one being paid.",
  BadNotice:
    "Pick a longer or shorter wait before payouts. It can be 14 days at most.",
  PayoutAlreadyLive:
    "Another payout from this collection is already approved. It must finish first.",
  PayoutNotApproved: "This payout has not been approved, or is already finished.",
  PayoutNotReady: "It is too early to pay this out. Members still have time to leave.",
  NoLivePayout:
    "You can only take your share back while an approved payout is waiting, or once the collection has closed.",
  AlreadyLeft: "This share has already been taken back.",
};

/**
 * Errors from the XLM token contract. It reuses the numbers above for its own
 * meanings, so only calls that move money may look here.
 */
const TOKEN_MESSAGES: Record<number, string> = {
  10: "You do not have enough test money for this. Get some from your wallet page.",
  14: "That address is new to Stellar. The first amount sent to it must be at least 1 XLM.",
};

export function tokenErrorMessage(code: number): string {
  return (
    TOKEN_MESSAGES[code] ?? "That address cannot receive this money right now."
  );
}

/** The contract's name for an error code, such as "AlreadyPaid". */
export function contractErrorName(code: number): string | undefined {
  return (ContractErrors as Record<number, { message: string }>)[code]?.message;
}

export function contractErrorMessage(code: number): string {
  const name = contractErrorName(code);
  return (
    (name && MESSAGES[name]) ?? `The contract refused this (error ${code}).`
  );
}

/** Finds the error code in a failed simulation, such as "Error(Contract, #12)". */
export function contractErrorCode(diagnostic: string): number | undefined {
  const match = /Error\(Contract, #(\d+)\)/.exec(diagnostic);
  return match ? Number(match[1]) : undefined;
}
