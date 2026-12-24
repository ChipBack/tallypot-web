import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "../config";
import { PAGE_SIZE } from "./events";
import { loadHistory } from "./history";

/** Each group's events, newest first, as the backend returns them. */
let groups: Record<number, ReturnType<typeof row>[]>;
let secondsBehind: number | null;
let asked: string[];

const key = (id: number) => String(id).padStart(6, "0");
const row = (id: number, address = "CANA") => ({
  id: key(id),
  type: "paid",
  collectionId: 1,
  address,
  amount: "10",
  at: "2026-12-24T09:01:54.000Z",
  txHash: "ab",
});
/** `count` rows with IDs that go down from `newest` in steps of `step`. */
const rows = (count: number, newest: number, step = 1, address?: string) =>
  Array.from({ length: count }, (_, i) => row(newest - i * step, address));

beforeEach(() => {
  secondsBehind = 4;
  asked = [];
  vi.spyOn(config, "backendUrl", "get").mockReturnValue("https://b.example");
  vi.stubGlobal("fetch", async (address: string) => {
    const { pathname, searchParams } = new URL(address);
    if (pathname === "/status") return Response.json({ secondsBehind });
    const id = Number(/^\/groups\/(\d+)\/history$/.exec(pathname)?.[1]);
    const before = searchParams.get("before");
    asked.push(`${id} ${before ?? "start"}`);
    const limit = Number(searchParams.get("limit"));
    return Response.json(
      groups[id]!.filter((event) => !before || event.id < before).slice(0, limit),
    );
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const ids = (events: { id: string }[]) => events.map(({ id }) => Number(id));

describe("loadHistory", () => {
  it("merges groups by event, newest first, and asks for each group once", async () => {
    groups = { 1: [row(9), row(4)], 2: [row(7), row(2)] };
    const { events, hasMore } = await loadHistory([1, 2, 1], 10);
    expect(ids(events)).toEqual([9, 7, 4, 2]);
    expect(hasMore).toBe(false);
    expect(asked).toEqual(["1 start", "2 start"]);
  });

  it("holds back events that a busier group could still come before", async () => {
    groups = {
      1: rows(PAGE_SIZE + 50, 10_000, 2),
      2: [row(9_951), row(9_801), row(5)],
    };
    const first = await loadHistory([1, 2], 10);
    expect(ids(first.events)).toContain(9_951);
    expect(ids(first.events)).not.toContain(9_801);
    expect(first.hasMore).toBe(true);

    const all = await loadHistory([1, 2], 500);
    expect(all.events).toHaveLength(PAGE_SIZE + 53);
    expect(ids(all.events)).toEqual(ids(all.events).toSorted((a, b) => b - a));
    expect(all.hasMore).toBe(false);
  });

  it("reads on past other people's events until it has enough", async () => {
    groups = { 1: [...rows(250, 10_000, 1, "CBEN"), row(3), row(2)] };
    const mine = (event: { address?: string }) => event.address === "CANA";
    const { events, hasMore } = await loadHistory([1], 1, mine);
    expect(ids(events)).toEqual([3, 2]);
    expect(hasMore).toBe(false);
    expect(asked).toHaveLength(3);
  });

  it("has nothing for a wallet without groups", async () => {
    expect(await loadHistory([], 10)).toEqual({
      events: [],
      hasMore: false,
      behind: false,
    });
  });

  it.each([null, 61])("is behind after %s seconds", async (seconds) => {
    groups = { 1: [] };
    secondsBehind = seconds;
    expect((await loadHistory([1], 10)).behind).toBe(true);
  });

  it("fails when the backend does, instead of looking empty", async () => {
    vi.stubGlobal("fetch", async () => Response.json({}, { status: 503 }));
    await expect(loadHistory([1], 10)).rejects.toThrow();
  });
});
