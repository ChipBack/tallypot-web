import { WAKE_TIMEOUT_MS } from "../backend";
import { config } from "../config";
import { UserError } from "../errors";
import { nameProblem, type Names } from "./name";

const UNAVAILABLE =
  "We cannot reach our names service right now. Try again in a few minutes.";

/** The code is wrong, or an officer has replaced it. */
export class BadCodeError extends UserError {}
/** The signer has no right to this, or the backend has not heard of them yet. */
export class NotKnownError extends UserError {}

/** A free host stops the backend when idle, and it needs about a minute to wake. */
export async function wakeBackend(): Promise<void> {
  await request("/health", {});
}

export async function fetchNames(
  groupId: number,
  code: string,
): Promise<Names> {
  // In a header, because addresses of pages end up in logs.
  const headers = { "X-Invite-Code": code };
  return readNames(await request(`/groups/${groupId}/names`, { headers }));
}

/** Leaves out anything that the backend's own rules would refuse. */
export function readNames(rows: unknown): Names {
  if (!Array.isArray(rows)) throw new Error("The names are not a list");
  return new Map(
    rows.flatMap(({ address, name }: Record<string, unknown>) =>
      typeof address === "string" &&
      typeof name === "string" &&
      !nameProblem(name)
        ? [[address, name]]
        : [],
    ),
  );
}

/** Saves a name and returns the one that was kept: the first for this address. */
export async function joinGroup(
  groupId: number,
  code: string,
  address: string,
  name: string,
): Promise<string> {
  const answer = await post(groupId, "join", { code, address, name });
  return (answer as { name: string }).name;
}

export function post(
  groupId: number,
  path: string,
  body: unknown,
): Promise<unknown> {
  return request(`/groups/${groupId}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function request(path: string, init: RequestInit): Promise<unknown> {
  if (!config.backendUrl) throw new UserError(UNAVAILABLE);
  const response = await fetch(config.backendUrl + path, {
    ...init,
    signal: AbortSignal.timeout(WAKE_TIMEOUT_MS),
  }).catch(() => undefined);
  if (response?.status === 204) return undefined;
  const answer: unknown = await response?.json().catch(() => undefined);
  if (response?.ok) return answer;
  throw refusal(response?.status, (answer as { code?: string })?.code);
}

function refusal(status: number | undefined, code: string | undefined) {
  if (status === 429) {
    return new UserError(
      "That was too many tries in a row. Wait a minute and try again.",
    );
  }
  switch (code) {
    case "BAD_CODE":
      return new BadCodeError(
        "This invite link does not work. Ask an officer for the new one.",
      );
    case "BAD_NAME":
      return new UserError("We cannot use that name. Try a simpler one.");
    case "TOO_MANY_NAMES":
      return new UserError(
        "This group has as many names as it can hold. Ask an officer to remove some.",
      );
    case "NOT_IN_GROUP":
    case "NOT_OFFICER":
      return new NotKnownError(
        "Our names service does not know you in this group yet. If the group is new, or you were just added or made an officer, wait a minute and try again.",
      );
    case "BAD_PROOF":
      return new UserError(
        "We could not confirm that it is you. Nothing was changed. Try again.",
      );
    default:
      return new UserError(UNAVAILABLE);
  }
}
