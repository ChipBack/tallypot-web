import { afterEach, describe, expect, it, vi } from "vitest";
import { config } from "../config";
import {
  CONTRACT_WITHOUT_CLOSING,
  nextChipBackCloses,
  provenRefund,
  refundShare,
  sharesAreEqual,
} from "./rules";

/** Five people paid 10 each toward 50, and one chipped back. */
const closed = {
  status: "Closed",
  total: 50n,
  target: 50n,
  amount: 10n,
  left: 1,
  balance: 40n,
};
const failed = { ...closed, status: "Failed", total: 30n, left: 0 };

afterEach(() => vi.restoreAllMocks());

describe("nextChipBackCloses", () => {
  it("is true when the target needs everybody still in", () => {
    expect(nextChipBackCloses({ ...closed, left: 0 })).toBe(true);
    expect(nextChipBackCloses({ ...closed, total: 60n, left: 0 })).toBe(false);
    expect(nextChipBackCloses({ ...closed, total: 60n, left: 1 })).toBe(true);
  });

  it("is never true on the contract without the rule", () => {
    vi.spyOn(config, "contractId", "get").mockReturnValue(
      CONTRACT_WITHOUT_CLOSING,
    );
    expect(nextChipBackCloses({ ...closed, left: 0 })).toBe(false);
  });
});

describe("refundShare", () => {
  it("is the full payment after a missed target", () => {
    // The first contract does not count refunds in `left`.
    expect(refundShare({ ...failed, balance: 10n })).toBe(10n);
  });

  it("is an equal share of what is left in a closed collection", () => {
    expect(refundShare(closed)).toBe(10n);
    expect(refundShare({ ...closed, balance: 20n })).toBe(5n);
  });
});

describe("sharesAreEqual", () => {
  it("is false when the shares have to be rounded", () => {
    expect(sharesAreEqual(closed)).toBe(true);
    expect(sharesAreEqual({ ...closed, balance: 21n })).toBe(false);
    expect(sharesAreEqual(failed)).toBe(true);
  });
});

describe("provenRefund", () => {
  it("is the full payment if nothing was spent", () => {
    expect(provenRefund({ ...closed, left: 2, balance: 30n })).toBe(10n);
    expect(provenRefund(failed)).toBe(10n);
  });

  it("is unknown if money was spent, or nobody is left to compare with", () => {
    expect(provenRefund({ ...closed, left: 2, balance: 15n })).toBeUndefined();
    expect(provenRefund({ ...closed, left: 5, balance: 0n })).toBeUndefined();
  });
});
