import { getJson, isCurrent, WAKE_TIMEOUT_MS } from "../backend";
import type { HistoryPage } from "./events";

export interface History<Event> {
  /** Newest first. */
  events: Event[];
  /** Whether there can be older ones. */
  hasMore: boolean;
  /** Whether the newest ones can be missing. */
  behind: boolean;
}

/**
 * The newest events that pass `keep`. It reads page after page until it has
 * `wanted` of them or reaches the end, and can return more than that.
 */
export async function loadHistory<Event>(
  fetchPage: (before?: string) => Promise<HistoryPage<Event>>,
  wanted: number,
  keep: (event: Event) => boolean = () => true,
): Promise<History<Event>> {
  const [status, list] = await Promise.all([
    getJson("/status", WAKE_TIMEOUT_MS),
    readPages(fetchPage, wanted, keep),
  ]);
  return { ...list, behind: !isCurrent(status) };
}

async function readPages<Event>(
  fetchPage: (before?: string) => Promise<HistoryPage<Event>>,
  wanted: number,
  keep: (event: Event) => boolean,
): Promise<Omit<History<Event>, "behind">> {
  const events: Event[] = [];
  let next: string | undefined;
  do {
    const page = await fetchPage(next);
    events.push(...page.events.filter(keep));
    next = page.next;
  } while (next && events.length < wanted);
  return { events, hasMore: next !== undefined };
}
