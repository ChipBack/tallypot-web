import type { Group, OfficerChange } from "../contract/types";

// These copy the contract's rules so that the page only offers what would work.
// The contract still decides.

/** One officer's request to replace another. Each officer has one slot. */
export interface Proposal extends OfficerChange {
  proposer: string;
}

type Officers = Pick<Group, "officers">;

export type ProposalState =
  | "open"
  | "expired"
  /** The officers have changed since, so it cannot be approved any more. */
  | "outdated";

export function proposalState(
  { old, new: replacement, expires_at }: Proposal,
  { officers }: Officers,
  now: number,
): ProposalState {
  if (!officers.includes(old) || officers.includes(replacement)) {
    return "outdated";
  }
  return now > expires_at ? "expired" : "open";
}

/** Why this officer cannot approve an open proposal, or undefined if they can. */
export function proposalProblem(
  { proposer, old }: Proposal,
  officer: string,
): string | undefined {
  if (officer === proposer) {
    return "You asked for this, so another officer has to approve it.";
  }
  if (officer === old) {
    return "This would replace you, so another officer has to approve it.";
  }
  return undefined;
}

/** Officers this one may ask to replace: everybody else. */
export function replaceableOfficers(
  { officers }: Officers,
  officer: string,
): string[] {
  return officers.filter((address) => address !== officer);
}
