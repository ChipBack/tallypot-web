import type { GroupPageData } from "@/lib/groups/group-page";
import { inviteMessage } from "@/lib/groups/invite";
import { SignInPanel } from "../sign-in-panel";
import { Card } from "../ui/card";
import { CopyAddress } from "../ui/copy-address";
import { CopyButton } from "../ui/copy-button";

/** For officers and members, to bring people in. */
export function InviteCard({ data }: { data: GroupPageData }) {
  const link = `${window.location.origin}/groups/${data.id}`;
  const message = inviteMessage(data.group.name, link);

  return (
    <Card aria-labelledby="invite" className="space-y-4">
      <h2 id="invite" className="text-xl font-bold tracking-tight">
        Invite people
      </h2>
      <p className="text-pretty">
        Send this message to your group. People reply with their wallet address,
        and an officer adds them.
      </p>
      <p className="rounded-control bg-background p-4 text-sm whitespace-pre-line wrap-anywhere">
        {message}
      </p>
      <CopyButton text={message} label="Copy invite" />
    </Card>
  );
}

/** For someone who followed an invite. */
export function JoinCard({ address }: { address: string | undefined }) {
  if (!address) {
    return (
      <div className="space-y-4">
        <p className="text-pretty">
          <strong>Were you invited?</strong> Create a wallet, then send its
          address to an officer. They will add you to the group.
        </p>
        <SignInPanel />
      </div>
    );
  }
  return (
    <Card aria-labelledby="join" className="space-y-4">
      <h2 id="join" className="text-xl font-bold tracking-tight">
        You are not in this group
      </h2>
      <p className="text-pretty">
        Send your wallet address to an officer of this group. Once they add you,
        you can pay into its collections.
      </p>
      <CopyAddress address={address} />
    </Card>
  );
}
