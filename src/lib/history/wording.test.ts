import { describe, expect, it } from "vitest";
import { describeActivity, describeOwnMoney } from "./wording";

describe("own money", () => {
  it.each([
    ["paid", "Paid in", "−12.50"],
    ["refunded", "Refunded", "+12.50"],
    ["chipped_back", "Chipped back", "+12.50"],
    ["payout_executed", "Payout received", "+12.50"],
    ["sent", "Sent", "−12.50"],
    ["received", "Received", "+12.50"],
  ] as const)("shows %s as %s %s", (type, label, amount) => {
    expect(describeOwnMoney({ type, amount: 125_000_000n })).toMatchObject({
      label,
      amount,
    });
  });
});

describe("activity", () => {
  it("starts with the officer who asked or approved", () => {
    expect(describeActivity({ type: "payout_requested", by: "CBEN" })).toEqual({
      by: "CBEN",
      before: "asked for a payout to",
    });
    expect(describeActivity({ type: "payout_approved", by: "CBEN" })).toEqual({
      by: "CBEN",
      before: "approved a payout to",
    });
  });

  it("does without the officer when the backend does not know", () => {
    expect(describeActivity({ type: "payout_requested" })).toEqual({
      before: "An officer asked for a payout to",
    });
    expect(describeActivity({ type: "paid" })).toEqual({ after: "paid in" });
  });
});
