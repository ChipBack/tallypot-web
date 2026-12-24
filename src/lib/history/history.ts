import { getJson, isCurrent, WAKE_TIMEOUT_MS } from "../backend";
import { fetchHistoryPage, type HistoryEvent } from "./events";

export interface History {
  /** Newest first. */
  events: HistoryEvent[];
  /** Whether there can be older ones. */
  hasMore: boolean;
  /** Whether the newest ones can be missing. */
  behind: boolean;
}

/** How far we have read one group's history. */
interface Progress {
  groupId: number;
  events: HistoryEvent[];
  /** Where to read on: missing before the first page and after the last. */
  next?: string;
}

/**
 * The newest events of some groups that pass `keep`. It reads until it has
 * `wanted` of them or reaches the end, and can return more than that.
 */
export async function loadHistory(
  groupIds: number[],
  wanted: number,
  keep: (event: HistoryEvent) => boolean = () => true,
): Promise<History> {
  const [status, list] = await Promise.all([
    getJson("/status", WAKE_TIMEOUT_MS),
    readGroups(groupIds, wanted, keep),
  ]);
  return { ...list, behind: !isCurrent(status) };
}

async function readGroups(
  groupIds: number[],
  wanted: number,
  keep: (event: HistoryEvent) => boolean,
): Promise<Omit<History, "behind">> {
  const groups: Progress[] = [...new Set(groupIds)].map((groupId) => ({
    groupId,
    events: [],
  }));
  await Promise.all(groups.map(readOn));
  for (;;) {
    // Until we read on, a group could still hold anything older than `edge`.
    const edge = groups.reduce(
      (newest, { next = "" }) => (next > newest ? next : newest),
      "",
    );
    const events = mergeEvents(groups.map((group) => group.events)).filter(
      (event) => event.id >= edge && keep(event),
    );
    if (!edge || events.length >= wanted) {
      return { events, hasMore: edge !== "" };
    }
    await Promise.all(groups.filter(({ next }) => next === edge).map(readOn));
  }
}

async function readOn(group: Progress): Promise<void> {
  const page = await fetchHistoryPage(group.groupId, group.next);
  group.events.push(...page.events);
  group.next = page.next;
}

/** Joins lists of events: newest first, and each event once. */
export function mergeEvents(lists: HistoryEvent[][]): HistoryEvent[] {
  const byId = new Map(lists.flat().map((event) => [event.id, event]));
  return [...byId.values()].sort((a, b) => (a.id < b.id ? 1 : -1));
}
