/** What to send people so that an officer can add them. */
export function inviteMessage(groupName: string, link: string): string {
  return `Join "${groupName}" on ChipBack, where our group collects money together.

1. Open ${link}
2. Create a wallet. You do not need a password.
3. Copy your wallet address and send it to an officer of the group. They will add you.

This is a test version. It only uses test money.`;
}
