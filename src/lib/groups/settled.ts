import { getGroup } from "../collections";
import { waitFor } from "../reads";
import type { OfficerSwap } from "./calls";
import { getProposals } from "./group-page";
import { findMembers } from "./members";

// The server we read from can be a moment behind the network. These wait until
// a finished call shows, so the page does not reload into its old state.

export async function waitForMembers(
  groupId: number,
  addresses: string[],
): Promise<void> {
  await waitFor(async () => {
    const found = await findMembers(groupId, addresses);
    return found.size === addresses.length || undefined;
  });
}

export async function waitForProposal(
  groupId: number,
  proposer: string,
  swap: OfficerSwap,
): Promise<void> {
  await waitFor(async () =>
    (await getProposals(groupId, [proposer])).find(
      (proposal) => proposal.old === swap.old && proposal.new === swap.new,
    ),
  );
}

export async function waitForOfficer(
  groupId: number,
  officer: string,
): Promise<void> {
  await waitFor(
    async () =>
      (await getGroup(groupId)).officers.includes(officer) || undefined,
  );
}
