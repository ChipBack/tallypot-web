import type { ContractCall } from "../calls/send";
import { contractErrorMessage, contractErrorName } from "../contract-errors";
import { chipback, xlmContractId } from "../stellar";
import type { NewCollection } from "./new-collection";
import type { Proposal } from "./proposals";

// Every call here names the officer who signs it.

export function createGroup(
  creator: string,
  name: string,
  otherOfficers: string[],
): ContractCall {
  return {
    prepare: () =>
      chipback.create_group({
        creator,
        name,
        token: xlmContractId,
        officers: [creator, ...otherOfficers],
      }),
  };
}

export function addMembers(
  officer: string,
  groupId: number,
  addresses: string[],
): ContractCall {
  return {
    prepare: () =>
      chipback.add_members({ officer, group_id: groupId, addresses }),
  };
}

export function openCollection(
  officer: string,
  groupId: number,
  collection: NewCollection,
): ContractCall {
  return {
    prepare: () =>
      chipback.open_collection({ officer, group_id: groupId, ...collection }),
  };
}

export type OfficerSwap = Pick<Proposal, "old" | "new">;

export function proposeOfficerChange(
  officer: string,
  groupId: number,
  swap: OfficerSwap,
): ContractCall {
  return {
    prepare: () =>
      chipback.propose_officer_change({ officer, group_id: groupId, ...swap }),
    explain: explainOfficerChange,
  };
}

/** Sends both addresses, so the officer can only approve what they saw. */
export function approveOfficerChange(
  officer: string,
  groupId: number,
  { proposer, old, new: replacement }: Proposal,
): ContractCall {
  return {
    prepare: () =>
      chipback.approve_officer_change({
        officer,
        group_id: groupId,
        proposer,
        old,
        new: replacement,
      }),
    explain: explainOfficerChange,
  };
}

/** The general messages for these two errors are about other calls. */
function explainOfficerChange(code: number): string {
  switch (contractErrorName(code)) {
    case "BadOfficerList":
      return "The officers have changed since you opened this page. Refresh it and look again.";
    case "ProposalNotFound":
      return "This request has changed or is gone. Refresh the page and look again.";
    default:
      return contractErrorMessage(code);
  }
}
