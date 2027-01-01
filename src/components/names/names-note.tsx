import Link from "next/link";
import { useNames } from "./names-provider";

/** Says once per page how far to trust the names, or why there are none. */
export function NamesNote({
  belongs,
  groupId,
}: {
  /** Whether the signed-in person is an officer or a member. */
  belongs: boolean | undefined;
  /** For pages other than the group's own, which has the card to get names. */
  groupId?: number;
}) {
  const { names, code, codeFailed, failed } = useNames();
  const text = codeFailed
    ? belongs
      ? "Your invite link for this group has stopped working, so you only see addresses."
      : "Your invite link for this group does not work. An officer may have replaced it, so ask for the new one."
    : names?.size
      ? "Nobody checks the names here. Anyone with the invite link can type any name, so go by the address."
      : failed &&
        "We cannot load names right now, so you only see addresses. Everything else works.";

  return (
    <p role="status" className="text-sm text-pretty text-muted empty:hidden">
      {text}
      {belongs && !code && groupId !== undefined && (
        <>
          {" "}
          <Link href={`/groups/${groupId}`} className="link">
            Show names on the group page
          </Link>
        </>
      )}
    </p>
  );
}
