import { joinGroup } from "./backend";
import { getInvite } from "./officer";

/**
 * Saves a name and returns the one that was kept. Without a code, the passkey gets it
 * first. `onCode` must keep that, so that trying again does not ask for the passkey.
 */
export async function saveName({
  groupId,
  code,
  address,
  name,
  onCode,
}: {
  groupId: number;
  code: string | undefined;
  address: string;
  name: string;
  onCode: (code: string) => void;
}): Promise<string> {
  if (!code) {
    code = await getInvite(groupId, address);
    onCode(code);
  }
  return joinGroup(groupId, code, address, name);
}
