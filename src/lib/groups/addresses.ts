import { addressProblem } from "../address";

/** The most members the contract adds in one call. */
export const MAX_ADDRESSES = 20;

/** One entry of a pasted list, and what will happen to it. */
export interface ListedAddress {
  address: string;
  status: "new" | "repeated" | "member" | "invalid";
  /** Set when the status is "invalid". */
  problem?: string;
}

/** Splits a pasted list at spaces, line breaks, commas and semicolons. */
export function parseAddressList(text: string): ListedAddress[] {
  const seen = new Set<string>();
  return text
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map((address) => {
      const problem = addressProblem(address);
      if (problem) return { address, status: "invalid", problem };
      if (seen.has(address)) return { address, status: "repeated" };
      seen.add(address);
      return { address, status: "new" };
    });
}

export function markMembers(
  list: ListedAddress[],
  members: ReadonlySet<string>,
): ListedAddress[] {
  return list.map((entry) =>
    entry.status === "new" && members.has(entry.address)
      ? { ...entry, status: "member" }
      : entry,
  );
}

export function addressesToAdd(list: ListedAddress[]): string[] {
  return list
    .filter(({ status }) => status === "new")
    .map(({ address }) => address);
}

/** Why a list cannot be used yet, or undefined if it can. */
export function listProblem(list: ListedAddress[]): string | undefined {
  if (list.length === 0) return "Paste at least one address.";
  const invalid = list.filter(({ status }) => status === "invalid").length;
  if (invalid > 0) {
    return invalid === 1
      ? "One entry is not right. Fix or remove it."
      : `${invalid} entries are not right. Fix or remove them.`;
  }
  const count = addressesToAdd(list).length;
  if (count > MAX_ADDRESSES) {
    return `You can add ${MAX_ADDRESSES} people at a time. This list has ${count}.`;
  }
  return undefined;
}

/**
 * What is wrong with each other officer of a new group, in the same order. The
 * contract needs at least three, so the first two cannot be left empty.
 */
export function otherOfficerProblems(
  creator: string,
  others: string[],
): (string | undefined)[] {
  return others.map((address, index) => {
    if (!address && index >= 2) return undefined;
    const problem = addressProblem(address);
    if (problem) return problem;
    if (address === creator) {
      return "That is your own address. You are already an officer.";
    }
    if (others.indexOf(address) < index) {
      return "This address is already in the list. Each officer needs their own wallet.";
    }
    return undefined;
  });
}
