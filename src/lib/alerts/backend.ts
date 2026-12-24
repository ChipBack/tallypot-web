import { config } from "../config";
import { UserError } from "../errors";

/** A free host stops the backend when idle and needs about a minute to wake it. */
export const WAKE_TIMEOUT_MS = 75_000;

const UNAVAILABLE =
  "We cannot reach our alerts service right now, so alerts could not be turned on. Try again in a few minutes.";
const BUSY =
  "That was too many tries in a row. Wait a minute, then turn on alerts again.";

/** Trying again would get the same answer. */
export class RefusedError extends UserError {}

/** The key that alerts are signed with. The browser needs it to subscribe. */
export async function fetchAlertsKey(signal: AbortSignal): Promise<string> {
  const response = await request("key", { signal });
  if (!response?.ok) throw new UserError(UNAVAILABLE);
  const { publicKey } = (await response.json().catch(() => ({}))) as {
    publicKey?: unknown;
  };
  if (typeof publicKey !== "string") throw new UserError(UNAVAILABLE);
  return publicKey;
}

/** Sends the wallet's alerts to this device. Safe to repeat. */
export async function addDevice(
  address: string,
  subscription: PushSubscription,
  signal: AbortSignal,
): Promise<void> {
  const response = await request("subscribe", {
    ...post({ address, subscription }),
    signal,
  });
  if (response?.ok) return;
  switch (response?.status) {
    case 409:
      throw new RefusedError(
        "This wallet already has alerts on 10 devices, and that is the most. Turn them off on one you do not use. If you did not add 10, someone else did. Until this works, open your collections often to check for payouts.",
      );
    case 400:
      throw new RefusedError(
        "We cannot send alerts to this browser. Chrome, Edge, Firefox and Safari work.",
      );
    case 429:
      throw new UserError(BUSY);
    default:
      throw new UserError(UNAVAILABLE);
  }
}

/** Stops all alerts to this device. Returns whether the backend confirmed it. */
export async function removeDevice(endpoint: string): Promise<boolean> {
  const response = await request("unsubscribe", {
    ...post({ subscription: { endpoint } }),
    signal: AbortSignal.timeout(WAKE_TIMEOUT_MS),
  });
  return response?.ok ?? false;
}

/** Undefined if there was no answer. */
async function request(
  path: string,
  init: RequestInit,
): Promise<Response | undefined> {
  if (!config.backendUrl) return undefined;
  return fetch(`${config.backendUrl}/notifications/${path}`, init).catch(
    () => undefined,
  );
}

function post(body: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}
