import { useNames } from "./names-provider";

/** Says once per page how far to trust the names, or why there are none. */
export function NamesNote() {
  const { names, codeFailed, failed } = useNames();
  const text = codeFailed
    ? "Your invite link for this group does not work. An officer may have replaced it, so ask for the new one."
    : names?.size
      ? "Nobody checks the names here. Anyone with the invite link can type any name, so go by the address."
      : failed &&
        "We cannot load names right now, so you only see addresses. Everything else works.";

  return (
    <p role="status" className="text-sm text-pretty text-muted empty:hidden">
      {text}
    </p>
  );
}
