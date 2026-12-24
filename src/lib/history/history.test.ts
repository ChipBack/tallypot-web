import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "../config";
import { xlmContractId } from "../stellar";
import { fetchGroupPage, fetchWalletPage, PAGE_SIZE } from "./events";
import { loadHistory } from "./history";

/** The backend's rows for each path, newest first. */
let lists: Record<string, ReturnType<typeof row>[]>;
let secondsBehind: number | null;
let asked: string[];

const key = (id: number) => String(id).padStart(6, "0");
const row = (id: number, address = "CANA", token = xlmContractId) => ({
  id: key(id),
  type: "paid",
  collectionId: 1,
  address,
  amount: "10",
  token,
  at: "2026-12-24T09:01:54.000Z",
  txHash: "ab",
});
/** `count` rows with IDs that go down from `newest`. */
const rows = (count: number, newest: number, address?: string, token?: string) =>
  Array.from({ length: count }, (_, i) => row(newest - i, address, token));

beforeEach(() => {
  secondsBehind = 4;
  asked = [];
  vi.spyOn(config, "backendUrl", "get").mockReturnValue("https://b.example");
  vi.stubGlobal("fetch", async (address: string) => {
    const { pathname, searchParams } = new URL(address);
    if (pathname === "/status") return Response.json({ secondsBehind });
    const before = searchParams.get("before");
    asked.push(`${pathname} ${before ?? "start"}`);
    const limit = Number(searchParams.get("limit"));
    return Response.json(
      lists[pathname]!.filter((event) => !before || event.id < before).slice(
        0,
        limit,
      ),
    );
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const ids = (events: { id: string }[]) => events.map(({ id }) => Number(id));
const group = (before?: string) => fetchGroupPage(1, before);
const wallet = (before?: string) => fetchWalletPage("CANA", before);

describe("loadHistory", () => {
  it("asks for no more pages than it needs", async () => {
    lists = { "/groups/1/history": rows(PAGE_SIZE + 50, 1_000) };
    const first = await loadHistory(group, 10);
    expect(first.events).toHaveLength(PAGE_SIZE);
    expect(first.hasMore).toBe(true);
    expect(asked).toEqual(["/groups/1/history start"]);

    const all = await loadHistory(group, 500);
    expect(ids(all.events)).toEqual(
      Array.from({ length: PAGE_SIZE + 50 }, (_, i) => 1_000 - i),
    );
    expect(all.hasMore).toBe(false);
  });

  it("reads on past other people's events until it has enough", async () => {
    lists = {
      "/groups/1/history": [...rows(250, 10_000, "CBEN"), row(3), row(2)],
    };
    const mine = (event: { address?: string }) => event.address === "CANA";
    const { events, hasMore } = await loadHistory(group, 1, mine);
    expect(ids(events)).toEqual([3, 2]);
    expect(hasMore).toBe(false);
    expect(asked).toHaveLength(3);
  });

  it("reads on past pages of a worthless token in a wallet's history", async () => {
    lists = {
      "/wallets/CANA/history": [
        row(9_999),
        ...rows(250, 9_000, "CANA", "CWORTHLESS"),
        row(3),
      ],
    };
    const { events, hasMore } = await loadHistory(wallet, 2);
    expect(ids(events)).toEqual([9_999, 3]);
    expect(hasMore).toBe(false);
  });

  it("has nothing for a wallet whose money never moved", async () => {
    lists = { "/wallets/CANA/history": [] };
    expect(await loadHistory(wallet, 10)).toEqual({
      events: [],
      hasMore: false,
      behind: false,
    });
  });

  it.each([null, 61])("is behind after %s seconds", async (seconds) => {
    lists = { "/groups/1/history": [] };
    secondsBehind = seconds;
    expect((await loadHistory(group, 10)).behind).toBe(true);
  });

  it("fails when the backend does, instead of looking empty", async () => {
    vi.stubGlobal("fetch", async () => Response.json({}, { status: 503 }));
    await expect(loadHistory(group, 10)).rejects.toThrow();
  });
});
