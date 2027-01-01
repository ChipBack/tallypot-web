import type { GroupPageData } from "@/lib/groups/group-page";
import { type Proposal, proposalProblem } from "@/lib/groups/proposals";
import { formatDate } from "@/lib/time";
import type { Action } from "../action-dialog";
import { Address } from "../ui/address";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Pill } from "../ui/pill";
import { approveOfficerAction } from "./group-actions";
import { SwapFacts } from "./swap-facts";

/** An open request to replace an officer. Everyone in the group can see it. */
export function ProposalCard({
  data: { id, viewer },
  proposal,
  onAction,
}: {
  data: GroupPageData;
  proposal: Proposal;
  onAction: (action: Action) => void;
}) {
  const problem =
    viewer?.isOfficer && proposalProblem(proposal, viewer.address);

  return (
    <Card aria-label="Officer change" className="space-y-4">
      <Pill tone="waiting" icon="○">
        Needs a second officer
      </Pill>
      <h2 className="text-lg font-medium">Replace an officer</h2>
      <SwapFacts swap={proposal} viewer={viewer?.address} />
      <p className="text-sm text-muted">
        Asked for by{" "}
        <Address
          address={proposal.proposer}
          viewer={viewer?.address}
          show="inline"
        />
        . Can be approved until {formatDate(proposal.expires_at)}.
      </p>
      {viewer?.isOfficer &&
        (problem ? (
          <p className="text-pretty">{problem}</p>
        ) : (
          <Button
            className="w-full"
            onClick={() =>
              onAction(approveOfficerAction(viewer.address, id, proposal))
            }
          >
            Review and approve
          </Button>
        ))}
    </Card>
  );
}
