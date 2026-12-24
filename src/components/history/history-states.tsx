import type { ReactNode } from "react";
import type { History } from "@/lib/history/history";
import { Button } from "../ui/button";
import { Loading } from "../ui/loading";
import { Notice } from "../ui/notice";

/** Everything around a list of events: loading, problems, and "Show more". */
export function HistoryStates({
  history,
  failed,
  shown,
  empty,
  onMore,
  onRetry,
  children,
}: {
  /** Missing until it has loaded once. */
  history: History<unknown> | undefined;
  /** Whether the last try to load it failed. */
  failed: boolean;
  /** How many events to show. */
  shown: number;
  /** What to say when there are none. */
  empty: string;
  onMore: () => void;
  onRetry: () => void;
  children: ReactNode;
}) {
  if (!history && !failed) {
    return (
      <Loading>
        Loading… This can take up to a minute if nobody has used ChipBack for a
        while.
      </Loading>
    );
  }
  const count = history?.events.length ?? 0;

  return (
    <div className="space-y-5">
      {failed ? (
        <div className="space-y-4">
          <Notice tone="warning">
            {history
              ? "We cannot reach our history service right now, so this list may be out of date."
              : "We cannot load this list right now. Your money is not affected."}
          </Notice>
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : (
        history?.behind && (
          <Notice tone="warning">
            This list is behind, so the newest changes can be missing.
          </Notice>
        )
      )}
      {history && count === 0 && (
        <p className="text-pretty text-muted">{empty}</p>
      )}
      {count > 0 && children}
      {history && (history.hasMore || count > shown) && (
        <Button
          variant="secondary"
          className="w-full"
          disabled={!failed && count < shown}
          onClick={onMore}
        >
          {!failed && count < shown ? "Loading…" : "Show more"}
        </Button>
      )}
    </div>
  );
}
