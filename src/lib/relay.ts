import type { RelayerResponse } from "smart-account-kit";
import { config } from "./config";
import { UserError } from "./errors";

const RELAY_DOWN =
  "Payments are not available right now because we cannot reach our payment service. Nothing was sent. Try again in a few minutes.";

/** A free host stops the relay when idle and needs about a minute to wake it. */
const WAKE_TIMEOUT_MS = 75_000;

const BUSY = "The payment service is busy. Nothing was sent. Wait a minute and try again.";

/** Answers that mean the relay refused the call before sending anything. */
const REFUSALS: Record<string, string> = {
  RATE_LIMITED: BUSY,
  POOL_CAPACITY: BUSY,
  NOT_CONFIGURED: RELAY_DOWN,
  // Not RELAY_UNAVAILABLE: that can also mean a lost reply. Our backend does not say
  // NOT_SENT yet, but it could when its own check could not reach the network.
  NOT_SENT: RELAY_DOWN,
  AUTH_EXPIRY_TOO_SHORT:
    "Too much time passed before we could send this. Nothing was sent. Try again.",
  FEE_LIMIT_EXCEEDED:
    "The network fee for this is more than we can cover. Nothing was sent.",
  UNAUTHORIZED: "The payment service refused this request. Nothing was sent.",
  INVALID_PARAMS: "The payment service refused this request. Nothing was sent.",
  INVALID_XDR: "The payment service refused this request. Nothing was sent.",
  SIMULATION_FAILED:
    "The network refused this request. Nothing was sent. Refresh the page and try again.",
};

/**
 * Checks that the relay answers before asking for a passkey, so nobody makes a
 * passkey for a wallet that cannot be created.
 */
export async function assertRelayReachable(): Promise<void> {
  if (!config.relayUrl) throw new UserError(RELAY_DOWN);
  const response = await fetch(new URL("health", config.relayUrl), {
    signal: AbortSignal.timeout(WAKE_TIMEOUT_MS),
  }).catch(() => undefined);
  if (!response?.ok) throw new UserError(RELAY_DOWN);
}

/**
 * Why the relay did not send the call, or undefined if it did or might have.
 * A lost reply is not a refusal: the call may still be on its way.
 */
export function relayRefusal(response: RelayerResponse): string | undefined {
  if (response.success) return undefined;
  return REFUSALS[response.errorCode ?? ""];
}

/** The transaction hash, which the relay also reports when it stops waiting. */
export function relayedHash(response: RelayerResponse): string | undefined {
  if (response.hash) return response.hash;
  const { details } = (response.details ?? {}) as {
    details?: { hash?: unknown };
  };
  return typeof details?.hash === "string" ? details.hash : undefined;
}
