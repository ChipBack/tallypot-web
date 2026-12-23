const TRIES = 5;
const INTERVAL_MS = 1_000;

/**
 * Reads what a finished call changed. The server we ask can be a moment behind
 * the network, so this looks again until `read` finds it, or gives up.
 */
export async function waitFor<T>(
  read: () => Promise<T | undefined>,
): Promise<T | undefined> {
  for (let attempt = 0; attempt < TRIES; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, INTERVAL_MS));
    }
    const result = await read().catch(() => undefined);
    if (result !== undefined) return result;
  }
  return undefined;
}
