import { getJson, WAKE_TIMEOUT_MS } from "../backend";

const TYPES = [
  "paid",
  "refunded",
  "chipped_back",
  "payout_requested",
  "payout_approved",
  "payout_executed",
  "payout_failed",
  "payout_cancelled",
  "collection_closed",
] as const;

/** The most the backend returns at once. */
export const PAGE_SIZE = 100;

export interface HistoryEvent {
  /** Later events have a higher ID, in every group. IDs compare as text. */
  id: string;
  type: (typeof TYPES)[number];
  collectionId: number;
  /**
   * The member whose money moved, or who a payout is for. Missing when the
   * collection closed.
   */
  address?: string;
  /** The officer who asked for or approved a payout, if the backend knows. */
  by?: string;
  /** What moved, or what was left when the collection closed. */
  amount: bigint;
  /** In seconds. */
  at: bigint;
  txHash: string;
}

/** One page of a group's history, newest first. */
export interface HistoryPage {
  events: HistoryEvent[];
  /** Where the next page starts. Missing on the last one. */
  next?: string;
}

export async function fetchHistoryPage(
  groupId: number,
  before?: string,
): Promise<HistoryPage> {
  const query = `?limit=${PAGE_SIZE}${before ? `&before=${before}` : ""}`;
  return readPage(
    await getJson(`/groups/${groupId}/history${query}`, WAKE_TIMEOUT_MS),
  );
}

export function readPage(rows: unknown): HistoryPage {
  if (!Array.isArray(rows)) throw new Error("The history is not a list");
  const last = rows.at(-1) as { id?: unknown } | undefined;
  return {
    events: rows.flatMap(readEvent),
    next: rows.length < PAGE_SIZE ? undefined : String(last?.id),
  };
}

/**
 * Leaves out what this version does not know, and payouts whose request is older
 * than the backend's records, because those have no address or amount.
 */
function readEvent(row: Record<string, unknown>): HistoryEvent[] {
  const { id, collectionId, address, by, amount, at, txHash } = row;
  const type = TYPES.find((known) => known === row.type);
  const isClosing = type === "collection_closed";
  const time = Date.parse(String(at));
  if (
    !type ||
    typeof id !== "string" ||
    typeof collectionId !== "number" ||
    (typeof address !== "string" && !isClosing) ||
    typeof amount !== "string" ||
    typeof txHash !== "string" ||
    !/^\d+$/.test(amount) ||
    Number.isNaN(time)
  ) {
    return [];
  }
  return [
    {
      id,
      type,
      collectionId,
      address: typeof address === "string" ? address : undefined,
      by: typeof by === "string" ? by : undefined,
      amount: BigInt(amount),
      at: BigInt(Math.floor(time / 1000)),
      txHash,
    },
  ];
}
