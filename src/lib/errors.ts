/** An error whose message was written for the person using the app. */
export class UserError extends Error {
  override readonly name = "UserError";
}

/** The browser reports a closed, refused or timed-out passkey prompt this way. */
function isPasskeyCancelled(error: unknown): boolean {
  return error instanceof Error && error.name === "NotAllowedError";
}

/** What to show for any error, without technical details. */
export function describeError(error: unknown): string {
  if (error instanceof UserError) return error.message;
  if (isPasskeyCancelled(error)) {
    return "The passkey prompt was closed or timed out. Nothing was sent.";
  }
  return "Something went wrong. Check your connection and try again.";
}
