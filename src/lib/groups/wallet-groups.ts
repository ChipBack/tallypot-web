import { config } from "../config";

const TIMEOUT_MS = 10_000;
/** The backend normally reads the network every 5 seconds. */
const MAX_SECONDS_BEHIND = 60;

/** What the backend knows about a wallet's groups. */
export interface WalletGroups {
  ids: number[];
  /**
   * "behind" means that the backend is up but has not read the latest changes,
   * so groups can be missing.
   */
  state: "current" | "behind" | "unavailable";
}

/** Never throws: people can still open groups when the backend is down. */
export async function fetchWalletGroups(
  address: string,
  backendUrl: string = config.backendUrl,
): Promise<WalletGroups> {
  if (!backendUrl) return { ids: [], state: "unavailable" };
  try {
    const [groups, status] = await Promise.all([
      getJson(`${backendUrl}/wallets/${address}/groups`),
      getJson(`${backendUrl}/status`),
    ]);
    return {
      ids: readGroupIds(groups),
      state: isCurrent(status) ? "current" : "behind",
    };
  } catch {
    return { ids: [], state: "unavailable" };
  }
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`The backend answered ${response.status}`);
  return response.json();
}

/** Someone who is an officer and a member has two rows for one group. */
function readGroupIds(rows: unknown): number[] {
  if (!Array.isArray(rows)) throw new Error("The list of groups is not a list");
  const ids = rows.map((row: { groupId?: unknown } | null) => {
    if (!Number.isInteger(row?.groupId)) throw new Error("A group has no ID");
    return row!.groupId as number;
  });
  return [...new Set(ids)];
}

function isCurrent(status: unknown): boolean {
  const { secondsBehind } = status as { secondsBehind?: unknown };
  return (
    typeof secondsBehind === "number" && secondsBehind <= MAX_SECONDS_BEHIND
  );
}
