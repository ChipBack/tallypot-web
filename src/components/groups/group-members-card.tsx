import { MembersPager } from "../members-pager";
import { Address } from "../ui/address";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { AddMembersForm } from "./add-members-form";
import type { GroupPartProps } from "./group-view";

export function GroupMembersCard({
  data,
  form,
  onForm,
  onAction,
  onPage,
}: GroupPartProps & { onPage: (page: number) => void }) {
  const { group, members, membersPage, viewer } = data;

  return (
    <Card aria-labelledby="members" className="space-y-4">
      <div>
        <h2 id="members" className="text-xl font-bold tracking-tight">
          Members
        </h2>
        <p className="text-muted">
          {group.member_count === 0
            ? "Nobody has been added yet."
            : `${group.member_count} in total`}
        </p>
      </div>
      {viewer?.isOfficer &&
        (form === "members" ? (
          <AddMembersForm
            groupId={data.id}
            officers={group.officers}
            officer={viewer.address}
            onAction={onAction}
            onClose={() => onForm(undefined)}
          />
        ) : (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => onForm("members")}
          >
            Add members
          </Button>
        ))}
      {members.length > 0 && (
        <ul className="divide-y divide-border">
          {members.map((member) => (
            <li key={member} className="py-3">
              <Address address={member} viewer={viewer?.address} short />
            </li>
          ))}
        </ul>
      )}
      <MembersPager
        page={membersPage}
        count={group.member_count}
        onPage={onPage}
      />
    </Card>
  );
}
