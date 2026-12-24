/** One share of a chip, moving into the chip or back to the person who paid it. */
export function MovingShare({ to }: { to: "chip" | "owner" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className="w-28 overflow-visible fill-none stroke-[19]"
    >
      <path
        className="stroke-action-top"
        d="M66.5 71.5A30 30 0 1 1 66.5 28.5"
      />
      {to === "chip" ? (
        <path
          className="stroke-action-top motion-safe:animate-share-in"
          d="M69.3 30.7A30 30 0 0 1 69.3 69.3"
        />
      ) : (
        <path
          className="translate-x-5 stroke-success motion-safe:animate-share-out"
          d="M69.3 30.7A30 30 0 0 1 69.3 69.3"
        />
      )}
    </svg>
  );
}
