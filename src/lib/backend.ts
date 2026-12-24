import { config } from "./config";

/** A free host stops the backend when idle and needs about a minute to wake it. */
export const WAKE_TIMEOUT_MS = 75_000;

/** The backend normally reads the network every 5 seconds. */
const MAX_SECONDS_BEHIND = 60;

/** Reads one of the backend's lists. Throws if it does not answer properly. */
export async function getJson(
  path: string,
  timeoutMs: number,
  backendUrl: string = config.backendUrl,
): Promise<unknown> {
  if (!backendUrl) throw new Error("There is no backend");
  const response = await fetch(backendUrl + path, {
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`The backend answered ${response.status}`);
  return response.json();
}

/** Whether an answer from `/status` says that the backend is up to date. */
export function isCurrent(status: unknown): boolean {
  const { secondsBehind } = status as { secondsBehind?: unknown };
  return (
    typeof secondsBehind === "number" && secondsBehind <= MAX_SECONDS_BEHIND
  );
}
