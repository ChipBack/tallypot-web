import { MEMBERS_PER_PAGE } from "@/lib/collections";
import { Button } from "./ui/button";

/** Moves through a long list of members. Shows nothing for a short one. */
export function MembersPager({
  page,
  count,
  onPage,
}: {
  /** Which page this is, from 0. */
  page: number;
  count: number;
  onPage: (page: number) => void;
}) {
  if (count <= MEMBERS_PER_PAGE) return null;
  const first = page * MEMBERS_PER_PAGE;
  const last = Math.min(first + MEMBERS_PER_PAGE, count);

  return (
    <nav
      aria-label="Members pages"
      className="flex items-center justify-between gap-3"
    >
      <Button
        variant="secondary"
        disabled={page === 0}
        onClick={() => onPage(page - 1)}
      >
        Previous
      </Button>
      <p role="status" className="text-center text-sm text-muted">
        {first + 1} to {last} of {count}
      </p>
      <Button
        variant="secondary"
        disabled={last >= count}
        onClick={() => onPage(page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
