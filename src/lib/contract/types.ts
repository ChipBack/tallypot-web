import {Address} from '@stellar/stellar-sdk';

    /**
 * Struct: Group
 */
export interface Group {
  member_count: number;
  name: string;
  officers: Array<string>;
  token: string;
}

/**
 * Struct: Payout
 */
export interface Payout {
  amount: bigint;
  approved_by: string | null;
  collection_id: number;
  /**
   * Last second to approve it or, once approved, to pay it.
   */
  expires_at: bigint;
  note: string;
  /**
   * When it can be paid. Empty until it is approved.
   */
  payable_at: bigint | null;
  payee: string;
  requested_by: string;
  status: PayoutStatus;
}

/**
 * Struct: Collection
 */
export interface Collection {
  /**
   * What each member pays.
   */
  amount: bigint;
  /**
   * The last approved payout, until it is paid, failed or cancelled. It may have
   * expired; `storage::has_live_payout` checks that.
   */
  approved_payout: number | null;
  /**
   * What the contract still holds for this collection.
   */
  balance: bigint;
  deadline: bigint;
  group_id: number;
  /**
   * How many payers got their share back, by chipping back or by a refund.
   */
  left: number;
  /**
   * Seconds an approved payout must wait before it can be paid.
   */
  notice: bigint;
  target: bigint;
  title: string;
  /**
   * Everything ever paid in. Never goes down.
   */
  total: bigint;
}

/**
 * Union: PayoutStatus
 */
 export type PayoutStatus =
  { tag: "Pending"; values: void } |
  /**
   * Waiting to be paid. Members can chip back until it is.
   */
  { tag: "Approved"; values: void } |
  { tag: "Executed"; values: void } |
  { tag: "Cancelled"; values: void } |
  /**
   * Could not be paid when its wait was over.
   */
  { tag: "Failed"; values: void };

/**
 * One row of `get_payments`. `paid_at` is empty if the member has not paid.
 */
export interface MemberPayment {
  /**
   * What the member took back on leaving. Empty if they have not left.
   */
  chipped_back: bigint | null;
  member: string;
  paid_at: bigint | null;
  /**
   * The `Refunded` event has the amount, which can be less than was paid if the
   * collection had closed after some of the money was spent.
   */
  refunded: boolean;
}

/**
 * Struct: OfficerChange
 */
export interface OfficerChange {
  expires_at: bigint;
  new: string;
  old: string;
}

/**
 * Returned by `get_collection`.
 */
export interface CollectionInfo {
  collection: Collection;
  status: CollectionStatus;
}

/**
 * Worked out by `storage::status`, never stored.
 */
 export type CollectionStatus =
  /**
   * Locked: no spending and no refunds.
   */
  { tag: "Open"; values: void } |
  /**
   * Can be spent, not refunded.
   */
  { tag: "Funded"; values: void } |
  /**
   * Missed its target. Can be refunded, never spent.
   */
  { tag: "Failed"; values: void } |
  /**
   * Reached its target, but the payers still in no longer add up to it. What is
   * left can be refunded, never spent.
   */
  { tag: "Closed"; values: void };

/**
 * The numbers are part of the public interface. Add new ones at the end.
 */
export const Error = {
  1 : { message: "GroupNotFound" },
  2 : { message: "CollectionNotFound" },
  3 : { message: "PayoutNotFound" },
  4 : { message: "ProposalNotFound" },
  5 : { message: "NotOfficer" },
  6 : { message: "NotMember" },
  7 : { message: "BadOfficerList" },
  8 : { message: "BadAmount" },
  9 : { message: "BadDeadline" },
  10 : { message: "TooLong" },
  11 : { message: "TooMany" },
  12 : { message: "AlreadyPaid" },
  13 : { message: "CollectionClosed" },
  14 : { message: "NotRefundable" },
  15 : { message: "NotPaid" },
  16 : { message: "AlreadyRefunded" },
  17 : { message: "NotFunded" },
  18 : { message: "InsufficientBalance" },
  19 : { message: "BadPayee" },
  20 : { message: "PayoutNotPending" },
  21 : { message: "RequestExpired" },
  22 : { message: "ApproverNotAllowed" },
  23 : { message: "BadNotice" },
  24 : { message: "PayoutAlreadyLive" },
  25 : { message: "PayoutNotApproved" },
  26 : { message: "PayoutNotReady" },
  27 : { message: "NoLivePayout" },
  28 : { message: "AlreadyLeft" }
}

/**
 * Event: Paid
 */
export interface PaidEvent {
  name: "Paid";
  data: {
    collection_id: number;
    member: string;
    amount?: bigint;
    paid_at?: bigint;
  };
}

/**
 * Event: Refunded
 */
export interface RefundedEvent {
  name: "Refunded";
  data: {
    collection_id: number;
    member: string;
    amount?: bigint;
  };
}

/**
 * Event: ChippedBack
 */
export interface ChippedBackEvent {
  name: "ChippedBack";
  data: {
    collection_id: number;
    member: string;
    amount?: bigint;
  };
}

/**
 * Event: MemberAdded
 */
export interface MemberAddedEvent {
  name: "MemberAdded";
  data: {
    group_id: number;
    member: string;
  };
}

/**
 * Event: GroupCreated
 */
export interface GroupCreatedEvent {
  name: "GroupCreated";
  data: {
    group_id: number;
    creator?: string;
    token?: string;
    officers?: Array<string>;
  };
}

/**
 * Event: PayoutFailed
 */
export interface PayoutFailedEvent {
  name: "PayoutFailed";
  data: {
    collection_id: number;
    payout_id: number;
  };
}

/**
 * Event: OfficerChanged
 */
export interface OfficerChangedEvent {
  name: "OfficerChanged";
  data: {
    group_id: number;
    old?: string;
    new?: string;
  };
}

/**
 * Event: PayoutApproved
 */
export interface PayoutApprovedEvent {
  name: "PayoutApproved";
  data: {
    collection_id: number;
    payout_id: number;
    approved_by?: string;
    payable_at?: bigint;
    expires_at?: bigint;
  };
}

/**
 * Event: PayoutExecuted
 */
export interface PayoutExecutedEvent {
  name: "PayoutExecuted";
  data: {
    collection_id: number;
    payout_id: number;
    approved_by?: string;
    payee?: string;
    amount?: bigint;
  };
}

/**
 * Event: PayoutCancelled
 */
export interface PayoutCancelledEvent {
  name: "PayoutCancelled";
  data: {
    collection_id: number;
    payout_id: number;
  };
}

/**
 * Event: PayoutRequested
 */
export interface PayoutRequestedEvent {
  name: "PayoutRequested";
  data: {
    collection_id: number;
    payout_id: number;
    requested_by?: string;
    payee?: string;
    amount?: bigint;
    note?: string;
    expires_at?: bigint;
  };
}

/**
 * Too many payers left. `balance` is what the others can now be refunded.
 */
export interface CollectionClosedEvent {
  name: "CollectionClosed";
  data: {
    collection_id: number;
    balance?: bigint;
  };
}

/**
 * Event: CollectionOpened
 */
export interface CollectionOpenedEvent {
  name: "CollectionOpened";
  data: {
    group_id: number;
    collection_id: number;
    title?: string;
    amount?: bigint;
    target?: bigint;
    deadline?: bigint;
    notice?: bigint;
  };
}

/**
 * Event: OfficerChangeProposed
 */
export interface OfficerChangeProposedEvent {
  name: "OfficerChangeProposed";
  data: {
    group_id: number;
    proposer: string;
    old?: string;
    new?: string;
  };
}
    export type ContractEvent = PaidEvent | RefundedEvent | ChippedBackEvent | MemberAddedEvent | GroupCreatedEvent | PayoutFailedEvent | OfficerChangedEvent | PayoutApprovedEvent | PayoutExecutedEvent | PayoutCancelledEvent | PayoutRequestedEvent | CollectionClosedEvent | CollectionOpenedEvent | OfficerChangeProposedEvent;
    