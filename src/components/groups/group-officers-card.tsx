import type { GroupPageData } from "@/lib/groups/group-page";
import { proposalState } from "@/lib/groups/proposals";
import { formatDate } from "@/lib/time";
import { OfficersPanel } from "../officers-panel";
import { Address } from "../ui/address";
import { Button } from "../ui/button";
import { Pill } from "../ui/pill";
import type { GroupPartProps } from "./group-view";
import { ReplaceOfficerForm } from "./replace-officer-form";

export function GroupOfficersCard({
  data,
  form,
  onForm,
  onAction,
}: GroupPartProps) {
  const { viewer } = data;

  return (
    <OfficersPanel data={data}>
      <EndedProposals data={data} />
      {viewer?.isOfficer &&
        (form === "officer" ? (
          <ReplaceOfficerForm
            data={data}
            officer={viewer.address}
            onAction={onAction}
            onClose={() => onForm(undefined)}
          />
        ) : (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => onForm("officer")}
          >
            Replace an officer
          </Button>
        ))}
    </OfficersPanel>
  );
}

/** Requests nobody can approve any more. The contract keeps them. */
function EndedProposals({
  data: { group, proposals, viewer, ledgerTime },
}: {
  data: GroupPageData;
}) {
  const ended = proposals
    .map((proposal) => ({
      proposal,
      state: proposalState(proposal, group, ledgerTime),
    }))
    .filter(({ state }) => state !== "open");
  if (ended.length === 0) return null;

  return (
    <ul className="divide-y divide-border border-y border-border">
      {ended.map(({ proposal, state }) => (
        <li key={proposal.proposer} className="space-y-2 py-4">
          <Pill tone="neutral" icon="–">
            {state === "expired" ? "Expired" : "Out of date"}
          </Pill>
          <p className="text-sm text-pretty text-muted">
            A request to replace{" "}
            <Address
              address={proposal.old}
              viewer={viewer?.address}
              show="inline"
            />{" "}
            with{" "}
            <Address
              address={proposal.new}
              viewer={viewer?.address}
              show="inline"
            />
            .{" "}
            {state === "expired"
              ? `It ran out on ${formatDate(proposal.expires_at)}.`
              : "The officers have changed since, so nobody can approve it."}
          </p>
        </li>
      ))}
    </ul>
  );
}
