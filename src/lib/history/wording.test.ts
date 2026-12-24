import { describe, expect, it } from "vitest";
import type { HistoryEvent } from "./events";
import { describeOwnMoney, isOwnMoney } from "./wording";

const event = (type: HistoryEvent["type"]): HistoryEvent => ({
  id: "1",
  type,
  collectionId: 1,
  address: "CANA",
  amount: 125_000_000n,
  at: 0n,
  txHash: "ab",
});

describe("own money", () => {
  it.each([
    ["paid", "Paid in", "−12.50"],
    ["refunded", "Refunded", "+12.50"],
    ["chipped_back", "Chipped back", "+12.50"],
    ["payout_executed", "Payout received", "+12.50"],
  ] as const)("shows %s as %s %s", (type, label, amount) => {
    expect(isOwnMoney(event(type), "CANA")).toBe(true);
    expect(describeOwnMoney(event(type))).toMatchObject({ label, amount });
  });

  it.each([
    "payout_requested",
    "payout_approved",
    "payout_failed",
    "payout_cancelled",
    "collection_closed",
  ] as const)("leaves out %s, because no money moved", (type) => {
    expect(isOwnMoney(event(type), "CANA")).toBe(false);
  });

  it("leaves out other people's money", () => {
    expect(isOwnMoney(event("paid"), "CBEN")).toBe(false);
  });
});
