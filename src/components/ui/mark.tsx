/** The ChipBack mark: a chip shaped like a C, with one share coming back to it. */
export function Mark({ className = "size-8" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className={`shrink-0 fill-none stroke-[19] ${className}`}
    >
      <path
        className="stroke-action-top"
        d="M66.5 71.5A30 30 0 1 1 66.5 28.5"
      />
      <path className="stroke-text" d="M77.5 28.5A30 30 0 0 1 77.5 71.5" />
    </svg>
  );
}
