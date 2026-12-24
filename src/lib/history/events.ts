import { getJson, WAKE_TIMEOUT_MS } from "../backend";
import { xlmContractId } from "../stellar";

const GROUP_TYPES = [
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

const WALLET_TYPES = [
  "paid",
  "refunded",
  "chipped_back",
  "payout_executed",
  "sent",
  "received",
] as const;

/** The most the backend returns at once. */
export const PAGE_SIZE = 100;

interface EventBase {
  /** Later events have a higher ID. */
  id: string;
  /** What moved, or what was left when the collection closed. */
  amount: bigint;
  /** In seconds. */
  at: bigint;
  txHash: string;
}

/** Something that happened in a group. */
export interface GroupEvent extends EventBase {
  type: (typeof GROUP_TYPES)[number];
  collectionId: number;
  /**
   * The member whose money moved, or who a payout is for. Missing when the
   * collection closed.
   */
  address?: string;
  /** The officer who asked for or approved a payout, if the backend knows. */
  by?: string;
}

/** Money that moved in or out of one wallet. */
export interface WalletEvent extends EventBase {
  type: (typeof WALLET_TYPES)[number];
  /** Missing when the money went straight from one wallet to another. */
  collectionId?: number;
  /** The other wallet, when the money was sent or received. */
  address: string;
}

/** One page of a history, newest first. */
export interface HistoryPage<Event> {
  events: Event[];
  /** Where the next page starts. Missing on the last one. */
  next?: string;
}

export async function fetchGroupPage(
  groupId: number,
  before?: string,
): Promise<HistoryPage<GroupEvent>> {
  return readPage(
    await fetchRows(`/groups/${groupId}/history`, before),
    readGroupEvent,
  );
}

export async function fetchWalletPage(
  address: string,
  before?: string,
): Promise<HistoryPage<WalletEvent>> {
  return readPage(
    await fetchRows(`/wallets/${address}/history`, before),
    readWalletEvent,
  );
}

function fetchRows(path: string, before?: string): Promise<unknown> {
  const query = `?limit=${PAGE_SIZE}${before ? `&before=${before}` : ""}`;
  return getJson(path + query, WAKE_TIMEOUT_MS);
}

type Row = Record<string, unknown>;

/** The next page starts after the last row, even if `readEvent` leaves that out. */
export function readPage<Event>(
  rows: unknown,
  readEvent: (row: Row) => Event | undefined,
): HistoryPage<Event> {
  if (!Array.isArray(rows)) throw new Error("The history is not a list");
  const last = rows.at(-1) as Row | undefined;
  return {
    events: rows.flatMap((row: Row) => readEvent(row) ?? []),
    next: rows.length < PAGE_SIZE ? undefined : String(last?.id),
  };
}

/**
 * Leaves out what this version does not know, and payouts whose request is older
 * than the backend's records, because those have no address or amount.
 */
export function readGroupEvent(row: Row): GroupEvent | undefined {
  const { collectionId, address, by } = row;
  const base = readBase(row);
  const type = GROUP_TYPES.find((known) => known === row.type);
  if (!base || !type || typeof collectionId !== "number") return undefined;
  if (typeof address !== "string" && type !== "collection_closed") {
    return undefined;
  }
  return {
    ...base,
    type,
    collectionId,
    address: typeof address === "string" ? address : undefined,
    by: typeof by === "string" ? by : undefined,
  };
}

/**
 * Leaves out what this version does not know, and all money but XLM. Anyone can
 * make a group with a worthless token of their own and pay it to somebody. Shown
 * here, it would look like they had received XLM.
 */
export function readWalletEvent(row: Row): WalletEvent | undefined {
  const { collectionId, address, token } = row;
  const base = readBase(row);
  const type = WALLET_TYPES.find((known) => known === row.type);
  if (!base || !type || typeof address !== "string") return undefined;
  if (token !== xlmContractId) return undefined;
  if (type === "sent" || type === "received") return { ...base, type, address };
  if (typeof collectionId !== "number") return undefined;
  return { ...base, type, address, collectionId };
}

function readBase({ id, amount, at, txHash }: Row): EventBase | undefined {
  const time = Date.parse(String(at));
  if (
    typeof id !== "string" ||
    typeof amount !== "string" ||
    typeof txHash !== "string" ||
    !/^\d+$/.test(amount) ||
    Number.isNaN(time)
  ) {
    return undefined;
  }
  return {
    id,
    amount: BigInt(amount),
    at: BigInt(Math.floor(time / 1000)),
    txHash,
  };
}
