const TRIES = 5;
const INTERVAL_MS = 1_000;

const pause = () => new Promise((resolve) => setTimeout(resolve, INTERVAL_MS));

/**
 * Reads what a finished call changed. The server we ask can be a moment behind
 * the network, so this looks again until `read` finds it, or gives up.
 */
export async function waitFor<T>(
  read: () => Promise<T | undefined>,
): Promise<T | undefined> {
  for (let attempt = 1; ; attempt += 1) {
    const result = await read().catch(() => undefined);
    if (result !== undefined || attempt === TRIES) return result;
    await pause();
  }
}

/** Repeats a read that failed, for a phone with a weak connection. */
export async function retry<T>(read: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await read();
    } catch (error) {
      if (attempt === TRIES) throw error;
      await pause();
    }
  }
}
