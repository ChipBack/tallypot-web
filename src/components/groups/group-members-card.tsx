import { MembersPager } from "../members-pager";
import { JoinedPeople } from "../names/joined-people";
import { useNames } from "../names/names-provider";
import { RemoveNameForm } from "../names/remove-name-form";
import { Address } from "../ui/address";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { AddMembersForm } from "./add-members-form";
import { addMembersAction } from "./group-actions";
import type { GroupPartProps } from "./group-view";

export function GroupMembersCard({
  data,
  form,
  onForm,
  onAction,
  onPage,
}: GroupPartProps & { onPage: (page: number) => void }) {
  const { group, members, officersNotMembers, membersPage, viewer } = data;
  const { names } = useNames();

  return (
    <Card aria-labelledby="members" className="space-y-4">
      <div>
        <h2 id="members" className="text-lg font-medium">
          Members
        </h2>
        <p className="text-muted">
          {group.member_count === 0
            ? "Nobody has been added yet."
            : `${group.member_count} in total`}
        </p>
      </div>
      {viewer?.isOfficer && officersNotMembers.length > 0 && (
        <div className="space-y-3 rounded-control bg-warning-soft p-4">
          <p className="text-pretty text-warning">
            {officersNotMembers.length === 1
              ? "One officer is not a member yet, so they cannot pay."
              : `${officersNotMembers.length} officers are not members yet, so they cannot pay.`}
          </p>
          <Button
            className="w-full"
            onClick={() =>
              onAction(
                addMembersAction(viewer.address, data.id, officersNotMembers),
              )
            }
          >
            {officersNotMembers.length === 1
              ? "Add this officer as a member"
              : "Add these officers as members"}
          </Button>
        </div>
      )}
      {viewer?.isOfficer && (
        <JoinedPeople
          data={data}
          officer={viewer.address}
          onAction={onAction}
        />
      )}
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
      {viewer?.isOfficer &&
        (form === "name" ? (
          <RemoveNameForm
            groupId={data.id}
            officer={viewer.address}
            onClose={() => onForm(undefined)}
          />
        ) : (
          names &&
          names.size > 0 && (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => onForm("name")}
            >
              Remove a name
            </Button>
          )
        ))}
    </Card>
  );
}
