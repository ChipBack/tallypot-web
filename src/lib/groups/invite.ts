/**
 * What to send people so that an officer can add them. With a code in the link, they
 * type their name instead of sending their address.
 */
export function inviteMessage(
  groupName: string,
  link: string,
  hasCode: boolean,
): string {
  return `Join "${groupName}" on ChipBack, where our group collects money together.

1. Open ${link}
2. Create a wallet. You do not need a password.
3. ${hasCode ? "Type your name. An officer will add you." : "Copy your address from the group page and send it to an officer. They will add you."}

This is a test version. It only uses test money.`;
}
