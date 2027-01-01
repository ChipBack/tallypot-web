import { BadCodeError, fetchNames } from "./backend";
import { savedCodes, savedGroups } from "./invite";
import type { Names } from "./name";

/**
 * The names from every group this device has a code for, for lists that are not about
 * one group. Somebody with several names always gets the one from the group with the
 * lowest number. A group that does not answer is left out.
 */
export async function loadKnownNames(): Promise<Names> {
  const groups = await Promise.all(
    savedGroups().map((id) => fetchWithSavedCodes(id).catch(() => new Map())),
  );
  // The last one counts, so the lowest number goes last.
  return new Map(groups.reverse().flatMap((names) => [...names]));
}

/** An old code stays saved, because the group's own page explains what happened to it. */
async function fetchWithSavedCodes(groupId: number): Promise<Names> {
  for (const code of savedCodes(groupId)) {
    try {
      return await fetchNames(groupId, code);
    } catch (error) {
      if (!(error instanceof BadCodeError)) throw error;
    }
  }
  return new Map();
}
