import {Error, Group, Payout, MemberPayment, PayoutStatus, CollectionInfo, OfficerChange, ContractEvent} from './types.js';
import {Result, Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address, xdr} from '@stellar/stellar-sdk';

export interface Client {
  /**
   * Pays the collection's fixed amount.
   */
  pay(args: { member: string | Address; collection_id: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  /**
   * Returns a payer's money from a failed collection, or their share of what is left
   * in a closed one. Anyone can call it, because the money can only go to the payer.
   */
  refund(args: { collection_id: number; member: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  /**
   * Takes back the member's share of what is left, and returns it. Works only while
   * an approved payout has not been paid, or once the collection is closed. The member
   * cannot pay in again. Closes the collection if the payers still in no longer add up
   * to the target.
   */
  chip_back(args: { member: string | Address; collection_id: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<bigint, Error>>>;
  get_group(args: { group_id: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<Group, Error>>>;
  is_member(args: { group_id: number; address: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<boolean>>;
  get_payout(args: { payout_id: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<Payout, Error>>>;
  /**
   * Adds members. Addresses that are already members are skipped.
   */
  add_members(args: { officer: string | Address; group_id: number; addresses: Array<string | Address> }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  /**
   * Returns up to `limit` members, starting at position `start`.
   */
  get_members(args: { group_id: number; start: number; limit: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<Array<string>, Error>>>;
  /**
   * Creates a group and returns its ID. `creator` must be one of the officers.
   */
  create_group(args: { creator: string | Address; name: string; token: string | Address; officers: Array<string | Address> }, options?: MethodOptions): Promise<AssembledTransaction<Result<number, Error>>>;
  /**
   * Returns who has paid, was refunded or left, in member order.
   */
  get_payments(args: { collection_id: number; start: number; limit: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<Array<MemberPayment>, Error>>>;
  /**
   * Cancels a payout that has not been paid. Only the officer who requested it can.
   */
  cancel_payout(args: { payout_id: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  /**
   * Approves a payout, which starts its wait. The approver can be neither the officer
   * who requested it nor the payee.
   */
  approve_payout(args: { officer: string | Address; payout_id: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  /**
   * Pays an approved payout once its wait is over. Anyone can call it. Returns
   * `Failed` if the collection is closed, if too little money is left, or if either
   * officer was replaced.
   */
  execute_payout(args: { payout_id: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<PayoutStatus, Error>>>;
  get_collection(args: { collection_id: number }, options?: MethodOptions): Promise<AssembledTransaction<Result<CollectionInfo, Error>>>;
  get_min_notice(options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  /**
   * Asks to spend from a funded collection and returns the payout ID.
   */
  request_payout(args: { officer: string | Address; collection_id: number; payee: string | Address; amount: bigint; note: string }, options?: MethodOptions): Promise<AssembledTransaction<Result<number, Error>>>;
  /**
   * Opens a collection and returns its ID. `notice` is how many seconds an approved
   * payout must wait, and cannot be changed later.
   */
  open_collection(args: { officer: string | Address; group_id: number; title: string; amount: bigint; target: bigint; deadline: bigint; notice: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<number, Error>>>;
  get_officer_change(args: { group_id: number; proposer: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<OfficerChange, Error>>>;
  /**
   * Approves the change that `proposer` proposed. `old` and `new` must match it.
   */
  approve_officer_change(args: { officer: string | Address; group_id: number; proposer: string | Address; old: string | Address; new: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  /**
   * Proposes replacing officer `old` with `new`.
   */
  propose_officer_change(args: { officer: string | Address; group_id: number; old: string | Address; new: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
}

export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAAAAAAACNQYXlzIHRoZSBjb2xsZWN0aW9uJ3MgZml4ZWQgYW1vdW50LgAAAAADcGF5AAAAAAIAAAAAAAAABm1lbWJlcgAAAAAAEwAAAAAAAAANY29sbGVjdGlvbl9pZAAAAAAAAAQAAAABAAAD6QAAAAIAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAKFSZXR1cm5zIGEgcGF5ZXIncyBtb25leSBmcm9tIGEgZmFpbGVkIGNvbGxlY3Rpb24sIG9yIHRoZWlyIHNoYXJlIG9mIHdoYXQgaXMgbGVmdAppbiBhIGNsb3NlZCBvbmUuIEFueW9uZSBjYW4gY2FsbCBpdCwgYmVjYXVzZSB0aGUgbW9uZXkgY2FuIG9ubHkgZ28gdG8gdGhlIHBheWVyLgAAAAAAAAZyZWZ1bmQAAAAAAAIAAAAAAAAADWNvbGxlY3Rpb25faWQAAAAAAAAEAAAAAAAAAAZtZW1iZXIAAAAAABMAAAABAAAD6QAAAAIAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAQRUYWtlcyBiYWNrIHRoZSBtZW1iZXIncyBzaGFyZSBvZiB3aGF0IGlzIGxlZnQsIGFuZCByZXR1cm5zIGl0LiBXb3JrcyBvbmx5IHdoaWxlCmFuIGFwcHJvdmVkIHBheW91dCBoYXMgbm90IGJlZW4gcGFpZCwgb3Igb25jZSB0aGUgY29sbGVjdGlvbiBpcyBjbG9zZWQuIFRoZSBtZW1iZXIKY2Fubm90IHBheSBpbiBhZ2Fpbi4gQ2xvc2VzIHRoZSBjb2xsZWN0aW9uIGlmIHRoZSBwYXllcnMgc3RpbGwgaW4gbm8gbG9uZ2VyIGFkZCB1cAp0byB0aGUgdGFyZ2V0LgAAAAljaGlwX2JhY2sAAAAAAAACAAAAAAAAAAZtZW1iZXIAAAAAABMAAAAAAAAADWNvbGxlY3Rpb25faWQAAAAAAAAEAAAAAQAAA+kAAAALAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAAJZ2V0X2dyb3VwAAAAAAAAAQAAAAAAAAAIZ3JvdXBfaWQAAAAEAAAAAQAAA+kAAAfQAAAABUdyb3VwAAAAAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAAJaXNfbWVtYmVyAAAAAAAAAgAAAAAAAAAIZ3JvdXBfaWQAAAAEAAAAAAAAAAdhZGRyZXNzAAAAABMAAAABAAAAAQ==", "AAAAAAAAAAAAAAAKZ2V0X3BheW91dAAAAAAAAQAAAAAAAAAJcGF5b3V0X2lkAAAAAAAABAAAAAEAAAPpAAAH0AAAAAZQYXlvdXQAAAAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAD1BZGRzIG1lbWJlcnMuIEFkZHJlc3NlcyB0aGF0IGFyZSBhbHJlYWR5IG1lbWJlcnMgYXJlIHNraXBwZWQuAAAAAAAAC2FkZF9tZW1iZXJzAAAAAAMAAAAAAAAAB29mZmljZXIAAAAAEwAAAAAAAAAIZ3JvdXBfaWQAAAAEAAAAAAAAAAlhZGRyZXNzZXMAAAAAAAPqAAAAEwAAAAEAAAPpAAAAAgAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAADxSZXR1cm5zIHVwIHRvIGBsaW1pdGAgbWVtYmVycywgc3RhcnRpbmcgYXQgcG9zaXRpb24gYHN0YXJ0YC4AAAALZ2V0X21lbWJlcnMAAAAAAwAAAAAAAAAIZ3JvdXBfaWQAAAAEAAAAAAAAAAVzdGFydAAAAAAAAAQAAAAAAAAABWxpbWl0AAAAAAAABAAAAAEAAAPpAAAD6gAAABMAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAEpDcmVhdGVzIGEgZ3JvdXAgYW5kIHJldHVybnMgaXRzIElELiBgY3JlYXRvcmAgbXVzdCBiZSBvbmUgb2YgdGhlIG9mZmljZXJzLgAAAAAADGNyZWF0ZV9ncm91cAAAAAQAAAAAAAAAB2NyZWF0b3IAAAAAEwAAAAAAAAAEbmFtZQAAABAAAAAAAAAABXRva2VuAAAAAAAAEwAAAAAAAAAIb2ZmaWNlcnMAAAPqAAAAEwAAAAEAAAPpAAAABAAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAADxSZXR1cm5zIHdobyBoYXMgcGFpZCwgd2FzIHJlZnVuZGVkIG9yIGxlZnQsIGluIG1lbWJlciBvcmRlci4AAAAMZ2V0X3BheW1lbnRzAAAAAwAAAAAAAAANY29sbGVjdGlvbl9pZAAAAAAAAAQAAAAAAAAABXN0YXJ0AAAAAAAABAAAAAAAAAAFbGltaXQAAAAAAAAEAAAAAQAAA+kAAAPqAAAH0AAAAA1NZW1iZXJQYXltZW50AAAAAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAGRgbWluX25vdGljZWAgaXMgdGhlIHNob3J0ZXN0IHBheW91dCB3YWl0LCBpbiBzZWNvbmRzLCB0aGF0IGEgY29sbGVjdGlvbiBvbgp0aGlzIGRlcGxveW1lbnQgY2FuIGhhdmUuAAAADV9fY29uc3RydWN0b3IAAAAAAAABAAAAAAAAAAptaW5fbm90aWNlAAAAAAAGAAAAAQAAA+kAAAACAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAE9DYW5jZWxzIGEgcGF5b3V0IHRoYXQgaGFzIG5vdCBiZWVuIHBhaWQuIE9ubHkgdGhlIG9mZmljZXIgd2hvIHJlcXVlc3RlZCBpdCBjYW4uAAAAAA1jYW5jZWxfcGF5b3V0AAAAAAAAAQAAAAAAAAAJcGF5b3V0X2lkAAAAAAAABAAAAAEAAAPpAAAAAgAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAAHFBcHByb3ZlcyBhIHBheW91dCwgd2hpY2ggc3RhcnRzIGl0cyB3YWl0LiBUaGUgYXBwcm92ZXIgY2FuIGJlIG5laXRoZXIgdGhlIG9mZmljZXIKd2hvIHJlcXVlc3RlZCBpdCBub3IgdGhlIHBheWVlLgAAAAAAAA5hcHByb3ZlX3BheW91dAAAAAAAAgAAAAAAAAAHb2ZmaWNlcgAAAAATAAAAAAAAAAlwYXlvdXRfaWQAAAAAAAAEAAAAAQAAA+kAAAACAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAALBQYXlzIGFuIGFwcHJvdmVkIHBheW91dCBvbmNlIGl0cyB3YWl0IGlzIG92ZXIuIEFueW9uZSBjYW4gY2FsbCBpdC4gUmV0dXJucwpgRmFpbGVkYCBpZiB0aGUgY29sbGVjdGlvbiBpcyBjbG9zZWQsIGlmIHRvbyBsaXR0bGUgbW9uZXkgaXMgbGVmdCwgb3IgaWYgZWl0aGVyCm9mZmljZXIgd2FzIHJlcGxhY2VkLgAAAA5leGVjdXRlX3BheW91dAAAAAAAAQAAAAAAAAAJcGF5b3V0X2lkAAAAAAAABAAAAAEAAAPpAAAH0AAAAAxQYXlvdXRTdGF0dXMAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAAAAAAAOZ2V0X2NvbGxlY3Rpb24AAAAAAAEAAAAAAAAADWNvbGxlY3Rpb25faWQAAAAAAAAEAAAAAQAAA+kAAAfQAAAADkNvbGxlY3Rpb25JbmZvAAAAAAfQAAAABUVycm9yAAAA", "AAAAAAAAAAAAAAAOZ2V0X21pbl9ub3RpY2UAAAAAAAAAAAABAAAABg==", "AAAAAAAAAEFBc2tzIHRvIHNwZW5kIGZyb20gYSBmdW5kZWQgY29sbGVjdGlvbiBhbmQgcmV0dXJucyB0aGUgcGF5b3V0IElELgAAAAAAAA5yZXF1ZXN0X3BheW91dAAAAAAABQAAAAAAAAAHb2ZmaWNlcgAAAAATAAAAAAAAAA1jb2xsZWN0aW9uX2lkAAAAAAAABAAAAAAAAAAFcGF5ZWUAAAAAAAATAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAABG5vdGUAAAAQAAAAAQAAA+kAAAAEAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAH5PcGVucyBhIGNvbGxlY3Rpb24gYW5kIHJldHVybnMgaXRzIElELiBgbm90aWNlYCBpcyBob3cgbWFueSBzZWNvbmRzIGFuIGFwcHJvdmVkCnBheW91dCBtdXN0IHdhaXQsIGFuZCBjYW5ub3QgYmUgY2hhbmdlZCBsYXRlci4AAAAAAA9vcGVuX2NvbGxlY3Rpb24AAAAABwAAAAAAAAAHb2ZmaWNlcgAAAAATAAAAAAAAAAhncm91cF9pZAAAAAQAAAAAAAAABXRpdGxlAAAAAAAAEAAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAZ0YXJnZXQAAAAAAAsAAAAAAAAACGRlYWRsaW5lAAAABgAAAAAAAAAGbm90aWNlAAAAAAAGAAAAAQAAA+kAAAAEAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAAAAAAASZ2V0X29mZmljZXJfY2hhbmdlAAAAAAACAAAAAAAAAAhncm91cF9pZAAAAAQAAAAAAAAACHByb3Bvc2VyAAAAEwAAAAEAAAPpAAAH0AAAAA1PZmZpY2VyQ2hhbmdlAAAAAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAAAAAExBcHByb3ZlcyB0aGUgY2hhbmdlIHRoYXQgYHByb3Bvc2VyYCBwcm9wb3NlZC4gYG9sZGAgYW5kIGBuZXdgIG11c3QgbWF0Y2ggaXQuAAAAFmFwcHJvdmVfb2ZmaWNlcl9jaGFuZ2UAAAAAAAUAAAAAAAAAB29mZmljZXIAAAAAEwAAAAAAAAAIZ3JvdXBfaWQAAAAEAAAAAAAAAAhwcm9wb3NlcgAAABMAAAAAAAAAA29sZAAAAAATAAAAAAAAAANuZXcAAAAAEwAAAAEAAAPpAAAAAgAAB9AAAAAFRXJyb3IAAAA=", "AAAAAAAAACxQcm9wb3NlcyByZXBsYWNpbmcgb2ZmaWNlciBgb2xkYCB3aXRoIGBuZXdgLgAAABZwcm9wb3NlX29mZmljZXJfY2hhbmdlAAAAAAAEAAAAAAAAAAdvZmZpY2VyAAAAABMAAAAAAAAACGdyb3VwX2lkAAAABAAAAAAAAAADb2xkAAAAABMAAAAAAAAAA25ldwAAAAATAAAAAQAAA+kAAAACAAAH0AAAAAVFcnJvcgAAAA==", "AAAAAQAAAAAAAAAAAAAABUdyb3VwAAAAAAAABAAAAAAAAAAMbWVtYmVyX2NvdW50AAAABAAAAAAAAAAEbmFtZQAAABAAAAAAAAAACG9mZmljZXJzAAAD6gAAABMAAAAAAAAABXRva2VuAAAAAAAAEw==", "AAAAAQAAAAAAAAAAAAAABlBheW91dAAAAAAACQAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAthcHByb3ZlZF9ieQAAAAPoAAAAEwAAAAAAAAANY29sbGVjdGlvbl9pZAAAAAAAAAQAAAA3TGFzdCBzZWNvbmQgdG8gYXBwcm92ZSBpdCBvciwgb25jZSBhcHByb3ZlZCwgdG8gcGF5IGl0LgAAAAAKZXhwaXJlc19hdAAAAAAABgAAAAAAAAAEbm90ZQAAABAAAAAwV2hlbiBpdCBjYW4gYmUgcGFpZC4gRW1wdHkgdW50aWwgaXQgaXMgYXBwcm92ZWQuAAAACnBheWFibGVfYXQAAAAAA+gAAAAGAAAAAAAAAAVwYXllZQAAAAAAABMAAAAAAAAADHJlcXVlc3RlZF9ieQAAABMAAAAAAAAABnN0YXR1cwAAAAAH0AAAAAxQYXlvdXRTdGF0dXM=", "AAAAAQAAAAAAAAAAAAAACkNvbGxlY3Rpb24AAAAAAAoAAAAWV2hhdCBlYWNoIG1lbWJlciBwYXlzLgAAAAAABmFtb3VudAAAAAAACwAAAH1UaGUgbGFzdCBhcHByb3ZlZCBwYXlvdXQsIHVudGlsIGl0IGlzIHBhaWQsIGZhaWxlZCBvciBjYW5jZWxsZWQuIEl0IG1heSBoYXZlCmV4cGlyZWQ7IGBzdG9yYWdlOjpoYXNfbGl2ZV9wYXlvdXRgIGNoZWNrcyB0aGF0LgAAAAAAAA9hcHByb3ZlZF9wYXlvdXQAAAAD6AAAAAQAAAAyV2hhdCB0aGUgY29udHJhY3Qgc3RpbGwgaG9sZHMgZm9yIHRoaXMgY29sbGVjdGlvbi4AAAAAAAdiYWxhbmNlAAAAAAsAAAAAAAAACGRlYWRsaW5lAAAABgAAAAAAAAAIZ3JvdXBfaWQAAAAEAAAARkhvdyBtYW55IHBheWVycyBnb3QgdGhlaXIgc2hhcmUgYmFjaywgYnkgY2hpcHBpbmcgYmFjayBvciBieSBhIHJlZnVuZC4AAAAAAARsZWZ0AAAABAAAADtTZWNvbmRzIGFuIGFwcHJvdmVkIHBheW91dCBtdXN0IHdhaXQgYmVmb3JlIGl0IGNhbiBiZSBwYWlkLgAAAAAGbm90aWNlAAAAAAAGAAAAAAAAAAZ0YXJnZXQAAAAAAAsAAAAAAAAABXRpdGxlAAAAAAAAEAAAAClFdmVyeXRoaW5nIGV2ZXIgcGFpZCBpbi4gTmV2ZXIgZ29lcyBkb3duLgAAAAAAAAV0b3RhbAAAAAAAAAs=", "AAAAAgAAAAAAAAAAAAAADFBheW91dFN0YXR1cwAAAAUAAAAAAAAAAAAAAAdQZW5kaW5nAAAAAAAAAAA2V2FpdGluZyB0byBiZSBwYWlkLiBNZW1iZXJzIGNhbiBjaGlwIGJhY2sgdW50aWwgaXQgaXMuAAAAAAAIQXBwcm92ZWQAAAAAAAAAAAAAAAhFeGVjdXRlZAAAAAAAAAAAAAAACUNhbmNlbGxlZAAAAAAAAAAAAAApQ291bGQgbm90IGJlIHBhaWQgd2hlbiBpdHMgd2FpdCB3YXMgb3Zlci4AAAAAAAAGRmFpbGVkAAA=", "AAAAAQAAAElPbmUgcm93IG9mIGBnZXRfcGF5bWVudHNgLiBgcGFpZF9hdGAgaXMgZW1wdHkgaWYgdGhlIG1lbWJlciBoYXMgbm90IHBhaWQuAAAAAAAAAAAAAA1NZW1iZXJQYXltZW50AAAAAAAABAAAAEJXaGF0IHRoZSBtZW1iZXIgdG9vayBiYWNrIG9uIGxlYXZpbmcuIEVtcHR5IGlmIHRoZXkgaGF2ZSBub3QgbGVmdC4AAAAAAAxjaGlwcGVkX2JhY2sAAAPoAAAACwAAAAAAAAAGbWVtYmVyAAAAAAATAAAAAAAAAAdwYWlkX2F0AAAAA+gAAAAGAAAAhFRoZSBgUmVmdW5kZWRgIGV2ZW50IGhhcyB0aGUgYW1vdW50LCB3aGljaCBjYW4gYmUgbGVzcyB0aGFuIHdhcyBwYWlkIGlmIHRoZQpjb2xsZWN0aW9uIGhhZCBjbG9zZWQgYWZ0ZXIgc29tZSBvZiB0aGUgbW9uZXkgd2FzIHNwZW50LgAAAAhyZWZ1bmRlZAAAAAE=", "AAAAAQAAAAAAAAAAAAAADU9mZmljZXJDaGFuZ2UAAAAAAAADAAAAAAAAAApleHBpcmVzX2F0AAAAAAAGAAAAAAAAAANuZXcAAAAAEwAAAAAAAAADb2xkAAAAABM=", "AAAAAQAAAB1SZXR1cm5lZCBieSBgZ2V0X2NvbGxlY3Rpb25gLgAAAAAAAAAAAAAOQ29sbGVjdGlvbkluZm8AAAAAAAIAAAAAAAAACmNvbGxlY3Rpb24AAAAAB9AAAAAKQ29sbGVjdGlvbgAAAAAAAAAAAAZzdGF0dXMAAAAAB9AAAAAQQ29sbGVjdGlvblN0YXR1cw==", "AAAAAgAAAC5Xb3JrZWQgb3V0IGJ5IGBzdG9yYWdlOjpzdGF0dXNgLCBuZXZlciBzdG9yZWQuAAAAAAAAAAAAEENvbGxlY3Rpb25TdGF0dXMAAAAEAAAAAAAAACNMb2NrZWQ6IG5vIHNwZW5kaW5nIGFuZCBubyByZWZ1bmRzLgAAAAAET3BlbgAAAAAAAAAbQ2FuIGJlIHNwZW50LCBub3QgcmVmdW5kZWQuAAAAAAZGdW5kZWQAAAAAAAAAAAAwTWlzc2VkIGl0cyB0YXJnZXQuIENhbiBiZSByZWZ1bmRlZCwgbmV2ZXIgc3BlbnQuAAAABkZhaWxlZAAAAAAAAAAAAG5SZWFjaGVkIGl0cyB0YXJnZXQsIGJ1dCB0aGUgcGF5ZXJzIHN0aWxsIGluIG5vIGxvbmdlciBhZGQgdXAgdG8gaXQuIFdoYXQgaXMKbGVmdCBjYW4gYmUgcmVmdW5kZWQsIG5ldmVyIHNwZW50LgAAAAAABkNsb3NlZAAA", "AAAABAAAAEZUaGUgbnVtYmVycyBhcmUgcGFydCBvZiB0aGUgcHVibGljIGludGVyZmFjZS4gQWRkIG5ldyBvbmVzIGF0IHRoZSBlbmQuAAAAAAAAAAAABUVycm9yAAAAAAAAHAAAAAAAAAANR3JvdXBOb3RGb3VuZAAAAAAAAAEAAAAAAAAAEkNvbGxlY3Rpb25Ob3RGb3VuZAAAAAAAAgAAAAAAAAAOUGF5b3V0Tm90Rm91bmQAAAAAAAMAAAAAAAAAEFByb3Bvc2FsTm90Rm91bmQAAAAEAAAAAAAAAApOb3RPZmZpY2VyAAAAAAAFAAAAAAAAAAlOb3RNZW1iZXIAAAAAAAAGAAAAAAAAAA5CYWRPZmZpY2VyTGlzdAAAAAAABwAAAAAAAAAJQmFkQW1vdW50AAAAAAAACAAAAAAAAAALQmFkRGVhZGxpbmUAAAAACQAAAAAAAAAHVG9vTG9uZwAAAAAKAAAAAAAAAAdUb29NYW55AAAAAAsAAAAAAAAAC0FscmVhZHlQYWlkAAAAAAwAAAAAAAAAEENvbGxlY3Rpb25DbG9zZWQAAAANAAAAAAAAAA1Ob3RSZWZ1bmRhYmxlAAAAAAAADgAAAAAAAAAHTm90UGFpZAAAAAAPAAAAAAAAAA9BbHJlYWR5UmVmdW5kZWQAAAAAEAAAAAAAAAAJTm90RnVuZGVkAAAAAAAAEQAAAAAAAAATSW5zdWZmaWNpZW50QmFsYW5jZQAAAAASAAAAAAAAAAhCYWRQYXllZQAAABMAAAAAAAAAEFBheW91dE5vdFBlbmRpbmcAAAAUAAAAAAAAAA5SZXF1ZXN0RXhwaXJlZAAAAAAAFQAAAAAAAAASQXBwcm92ZXJOb3RBbGxvd2VkAAAAAAAWAAAAAAAAAAlCYWROb3RpY2UAAAAAAAAXAAAAAAAAABFQYXlvdXRBbHJlYWR5TGl2ZQAAAAAAABgAAAAAAAAAEVBheW91dE5vdEFwcHJvdmVkAAAAAAAAGQAAAAAAAAAOUGF5b3V0Tm90UmVhZHkAAAAAABoAAAAAAAAADE5vTGl2ZVBheW91dAAAABsAAAAAAAAAC0FscmVhZHlMZWZ0AAAAABw=", "AAAABQAAAAAAAAAAAAAABFBhaWQAAAABAAAABHBhaWQAAAAEAAAAAAAAAA1jb2xsZWN0aW9uX2lkAAAAAAAABAAAAAEAAAAAAAAABm1lbWJlcgAAAAAAEwAAAAEAAAAAAAAABmFtb3VudAAAAAAACwAAAAAAAAAAAAAAB3BhaWRfYXQAAAAABgAAAAAAAAAC", "AAAABQAAAAAAAAAAAAAACFJlZnVuZGVkAAAAAQAAAAhyZWZ1bmRlZAAAAAMAAAAAAAAADWNvbGxlY3Rpb25faWQAAAAAAAAEAAAAAQAAAAAAAAAGbWVtYmVyAAAAAAATAAAAAQAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAI=", "AAAABQAAAAAAAAAAAAAAC0NoaXBwZWRCYWNrAAAAAAEAAAAMY2hpcHBlZF9iYWNrAAAAAwAAAAAAAAANY29sbGVjdGlvbl9pZAAAAAAAAAQAAAABAAAAAAAAAAZtZW1iZXIAAAAAABMAAAABAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAAAg==", "AAAABQAAAAAAAAAAAAAAC01lbWJlckFkZGVkAAAAAAEAAAAMbWVtYmVyX2FkZGVkAAAAAgAAAAAAAAAIZ3JvdXBfaWQAAAAEAAAAAQAAAAAAAAAGbWVtYmVyAAAAAAATAAAAAQAAAAI=", "AAAABQAAAAAAAAAAAAAADEdyb3VwQ3JlYXRlZAAAAAEAAAANZ3JvdXBfY3JlYXRlZAAAAAAAAAQAAAAAAAAACGdyb3VwX2lkAAAABAAAAAEAAAAAAAAAB2NyZWF0b3IAAAAAEwAAAAAAAAAAAAAABXRva2VuAAAAAAAAEwAAAAAAAAAAAAAACG9mZmljZXJzAAAD6gAAABMAAAAAAAAAAg==", "AAAABQAAAAAAAAAAAAAADFBheW91dEZhaWxlZAAAAAEAAAANcGF5b3V0X2ZhaWxlZAAAAAAAAAIAAAAAAAAADWNvbGxlY3Rpb25faWQAAAAAAAAEAAAAAQAAAAAAAAAJcGF5b3V0X2lkAAAAAAAABAAAAAEAAAAC", "AAAABQAAAAAAAAAAAAAADk9mZmljZXJDaGFuZ2VkAAAAAAABAAAAD29mZmljZXJfY2hhbmdlZAAAAAADAAAAAAAAAAhncm91cF9pZAAAAAQAAAABAAAAAAAAAANvbGQAAAAAEwAAAAAAAAAAAAAAA25ldwAAAAATAAAAAAAAAAI=", "AAAABQAAAAAAAAAAAAAADlBheW91dEFwcHJvdmVkAAAAAAABAAAAD3BheW91dF9hcHByb3ZlZAAAAAAFAAAAAAAAAA1jb2xsZWN0aW9uX2lkAAAAAAAABAAAAAEAAAAAAAAACXBheW91dF9pZAAAAAAAAAQAAAABAAAAAAAAAAthcHByb3ZlZF9ieQAAAAATAAAAAAAAAAAAAAAKcGF5YWJsZV9hdAAAAAAABgAAAAAAAAAAAAAACmV4cGlyZXNfYXQAAAAAAAYAAAAAAAAAAg==", "AAAABQAAAAAAAAAAAAAADlBheW91dEV4ZWN1dGVkAAAAAAABAAAAD3BheW91dF9leGVjdXRlZAAAAAAFAAAAAAAAAA1jb2xsZWN0aW9uX2lkAAAAAAAABAAAAAEAAAAAAAAACXBheW91dF9pZAAAAAAAAAQAAAABAAAAAAAAAAthcHByb3ZlZF9ieQAAAAATAAAAAAAAAAAAAAAFcGF5ZWUAAAAAAAATAAAAAAAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAI=", "AAAABQAAAAAAAAAAAAAAD1BheW91dENhbmNlbGxlZAAAAAABAAAAEHBheW91dF9jYW5jZWxsZWQAAAACAAAAAAAAAA1jb2xsZWN0aW9uX2lkAAAAAAAABAAAAAEAAAAAAAAACXBheW91dF9pZAAAAAAAAAQAAAABAAAAAg==", "AAAABQAAAAAAAAAAAAAAD1BheW91dFJlcXVlc3RlZAAAAAABAAAAEHBheW91dF9yZXF1ZXN0ZWQAAAAHAAAAAAAAAA1jb2xsZWN0aW9uX2lkAAAAAAAABAAAAAEAAAAAAAAACXBheW91dF9pZAAAAAAAAAQAAAABAAAAAAAAAAxyZXF1ZXN0ZWRfYnkAAAATAAAAAAAAAAAAAAAFcGF5ZWUAAAAAAAATAAAAAAAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAAAAAAEbm90ZQAAABAAAAAAAAAAAAAAAApleHBpcmVzX2F0AAAAAAAGAAAAAAAAAAI=", "AAAABQAAAEdUb28gbWFueSBwYXllcnMgbGVmdC4gYGJhbGFuY2VgIGlzIHdoYXQgdGhlIG90aGVycyBjYW4gbm93IGJlIHJlZnVuZGVkLgAAAAAAAAAAEENvbGxlY3Rpb25DbG9zZWQAAAABAAAAEWNvbGxlY3Rpb25fY2xvc2VkAAAAAAAAAgAAAAAAAAANY29sbGVjdGlvbl9pZAAAAAAAAAQAAAABAAAAAAAAAAdiYWxhbmNlAAAAAAsAAAAAAAAAAg==", "AAAABQAAAAAAAAAAAAAAEENvbGxlY3Rpb25PcGVuZWQAAAABAAAAEWNvbGxlY3Rpb25fb3BlbmVkAAAAAAAABwAAAAAAAAAIZ3JvdXBfaWQAAAAEAAAAAQAAAAAAAAANY29sbGVjdGlvbl9pZAAAAAAAAAQAAAABAAAAAAAAAAV0aXRsZQAAAAAAABAAAAAAAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAAAAAAAAZ0YXJnZXQAAAAAAAsAAAAAAAAAAAAAAAhkZWFkbGluZQAAAAYAAAAAAAAAAAAAAAZub3RpY2UAAAAAAAYAAAAAAAAAAg==", "AAAABQAAAAAAAAAAAAAAFU9mZmljZXJDaGFuZ2VQcm9wb3NlZAAAAAAAAAEAAAAXb2ZmaWNlcl9jaGFuZ2VfcHJvcG9zZWQAAAAABAAAAAAAAAAIZ3JvdXBfaWQAAAAEAAAAAQAAAAAAAAAIcHJvcG9zZXIAAAATAAAAAQAAAAAAAAADb2xkAAAAABMAAAAAAAAAAAAAAANuZXcAAAAAEwAAAAAAAAAC"]),
      options
    );
  }

   static deploy<T = Client>(args: { min_notice: bigint }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    pay : this.txFromJson<Result<null, Error>>,  refund : this.txFromJson<Result<null, Error>>,  chip_back : this.txFromJson<Result<bigint, Error>>,  get_group : this.txFromJson<Result<Group, Error>>,  is_member : this.txFromJson<boolean>,  get_payout : this.txFromJson<Result<Payout, Error>>,  add_members : this.txFromJson<Result<null, Error>>,  get_members : this.txFromJson<Result<Array<string>, Error>>,  create_group : this.txFromJson<Result<number, Error>>,  get_payments : this.txFromJson<Result<Array<MemberPayment>, Error>>,  cancel_payout : this.txFromJson<Result<null, Error>>,  approve_payout : this.txFromJson<Result<null, Error>>,  execute_payout : this.txFromJson<Result<PayoutStatus, Error>>,  get_collection : this.txFromJson<Result<CollectionInfo, Error>>,  get_min_notice : this.txFromJson<bigint>,  request_payout : this.txFromJson<Result<number, Error>>,  open_collection : this.txFromJson<Result<number, Error>>,  get_officer_change : this.txFromJson<Result<OfficerChange, Error>>,  approve_officer_change : this.txFromJson<Result<null, Error>>,  propose_officer_change : this.txFromJson<Result<null, Error>>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

  /**
   * Parse a raw contract event (topics + data) into a typed {@link ContractEvent}.
   */
  parseEvent(topics: xdr.ScVal[] | string[], data: xdr.ScVal | string): ContractEvent | undefined {
    return this.spec.parseEvent(topics, data) as ContractEvent | undefined;
  }
  /**
   * Build a topics filter row for the "Paid" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  paidEventFilter(topicValues?: { collection_id?: number; member?: string | Address }): string[] {
    return this.spec.eventTopicFilter("Paid", topicValues);
  }
  /**
   * Build a topics filter row for the "Refunded" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  refundedEventFilter(topicValues?: { collection_id?: number; member?: string | Address }): string[] {
    return this.spec.eventTopicFilter("Refunded", topicValues);
  }
  /**
   * Build a topics filter row for the "ChippedBack" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  chippedBackEventFilter(topicValues?: { collection_id?: number; member?: string | Address }): string[] {
    return this.spec.eventTopicFilter("ChippedBack", topicValues);
  }
  /**
   * Build a topics filter row for the "MemberAdded" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  memberAddedEventFilter(topicValues?: { group_id?: number; member?: string | Address }): string[] {
    return this.spec.eventTopicFilter("MemberAdded", topicValues);
  }
  /**
   * Build a topics filter row for the "GroupCreated" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  groupCreatedEventFilter(topicValues?: { group_id?: number }): string[] {
    return this.spec.eventTopicFilter("GroupCreated", topicValues);
  }
  /**
   * Build a topics filter row for the "PayoutFailed" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  payoutFailedEventFilter(topicValues?: { collection_id?: number; payout_id?: number }): string[] {
    return this.spec.eventTopicFilter("PayoutFailed", topicValues);
  }
  /**
   * Build a topics filter row for the "OfficerChanged" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  officerChangedEventFilter(topicValues?: { group_id?: number }): string[] {
    return this.spec.eventTopicFilter("OfficerChanged", topicValues);
  }
  /**
   * Build a topics filter row for the "PayoutApproved" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  payoutApprovedEventFilter(topicValues?: { collection_id?: number; payout_id?: number }): string[] {
    return this.spec.eventTopicFilter("PayoutApproved", topicValues);
  }
  /**
   * Build a topics filter row for the "PayoutExecuted" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  payoutExecutedEventFilter(topicValues?: { collection_id?: number; payout_id?: number }): string[] {
    return this.spec.eventTopicFilter("PayoutExecuted", topicValues);
  }
  /**
   * Build a topics filter row for the "PayoutCancelled" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  payoutCancelledEventFilter(topicValues?: { collection_id?: number; payout_id?: number }): string[] {
    return this.spec.eventTopicFilter("PayoutCancelled", topicValues);
  }
  /**
   * Build a topics filter row for the "PayoutRequested" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  payoutRequestedEventFilter(topicValues?: { collection_id?: number; payout_id?: number }): string[] {
    return this.spec.eventTopicFilter("PayoutRequested", topicValues);
  }
  /**
   * Build a topics filter row for the "CollectionClosed" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  collectionClosedEventFilter(topicValues?: { collection_id?: number }): string[] {
    return this.spec.eventTopicFilter("CollectionClosed", topicValues);
  }
  /**
   * Build a topics filter row for the "CollectionOpened" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  collectionOpenedEventFilter(topicValues?: { group_id?: number; collection_id?: number }): string[] {
    return this.spec.eventTopicFilter("CollectionOpened", topicValues);
  }
  /**
   * Build a topics filter row for the "OfficerChangeProposed" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  officerChangeProposedEventFilter(topicValues?: { group_id?: number; proposer?: string | Address }): string[] {
    return this.spec.eventTopicFilter("OfficerChangeProposed", topicValues);
  }
}