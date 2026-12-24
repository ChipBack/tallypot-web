import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { config } from "../config";
import { findRefund } from "./my-refund";

const event = (type: string, collectionId: number, address: string | null) => ({
  id: "1",
  type,
  collectionId,
  address,
  amount: "80",
  at: "2026-12-24T09:01:54.000Z",
  txHash: "ab",
});
let events: ReturnType<typeof event>[];

beforeEach(() => {
  vi.spyOn(config, "backendUrl", "get").mockReturnValue("https://b.example");
  vi.stubGlobal("fetch", async (address: string) =>
    Response.json(address.endsWith("/status") ? { secondsBehind: 1 } : events),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("finds what the member got back from this collection", async () => {
  events = [event("refunded", 7, "CANA")];
  expect(await findRefund(1, 7, "CANA")).toBe(80n);
});

it("takes no other event for it", async () => {
  events = [
    event("refunded", 7, "CBEN"),
    event("refunded", 8, "CANA"),
    event("chipped_back", 7, "CANA"),
    event("collection_closed", 7, null),
  ];
  expect(await findRefund(1, 7, "CANA")).toBeUndefined();
});
