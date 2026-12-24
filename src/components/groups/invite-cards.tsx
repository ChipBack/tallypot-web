import type { GroupPageData } from "@/lib/groups/group-page";
import { inviteMessage } from "@/lib/groups/invite";
import { inviteLink } from "@/lib/names/invite";
import { GetInviteLink, ReplaceInviteLink } from "../names/invite-link";
import { useNames } from "../names/names-provider";
import { YourName } from "../names/your-name";
import { SignInPanel } from "../sign-in-panel";
import { Card } from "../ui/card";
import { CopyAddress } from "../ui/copy-address";
import { CopyButton } from "../ui/copy-button";
import { ShareButton } from "../ui/share-button";

/** For officers and members, to bring people in. */
export function InviteCard({ data }: { data: GroupPageData }) {
  const { code } = useNames();
  const link = inviteLink(window.location.origin, data.id, code);
  const message = inviteMessage(data.group.name, link, code !== undefined);
  const officer = data.viewer?.isOfficer && data.viewer.address;

  return (
    <Card aria-labelledby="invite" className="space-y-4">
      <h2 id="invite" className="text-lg font-medium">
        Invite people
      </h2>
      {officer && !code && <GetInviteLink groupId={data.id} officer={officer} />}
      <p className="text-pretty">
        {code
          ? "Send this message only to your group. Anyone with the link can see the group's names and type one. An officer then adds each person."
          : `${officer ? "Or send" : "Send"} this message to your group. People reply with their wallet address, and an officer adds them.`}
      </p>
      <p className="rounded-control bg-background p-4 text-sm whitespace-pre-line wrap-anywhere">
        {message}
      </p>
      <div className="flex flex-wrap items-start gap-3">
        <ShareButton text={message} label="Share invite" />
        <CopyButton text={message} label="Copy invite" />
      </div>
      {officer && code && (
        <ReplaceInviteLink groupId={data.id} officer={officer} />
      )}
    </Card>
  );
}

/** For someone who followed an invite. */
export function JoinCard({
  groupId,
  address,
}: {
  groupId: number;
  address: string | undefined;
}) {
  const { code } = useNames();

  if (!address) {
    return (
      <div className="space-y-4">
        <p className="text-pretty">
          <strong>Were you invited?</strong>{" "}
          {code
            ? "Create a wallet or sign in, then type your name. An officer will add you to the group."
            : "Create a wallet, then send its address to an officer. They will add you to the group."}
        </p>
        <SignInPanel />
      </div>
    );
  }
  if (code) {
    return (
      <YourName groupId={groupId} code={code} address={address} belongs={false} />
    );
  }
  return (
    <Card aria-labelledby="join" className="space-y-4">
      <h2 id="join" className="text-lg font-medium">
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
