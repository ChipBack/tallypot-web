import { describe, expect, it } from "vitest";
import { formatXlm, parseXlm } from "./money";

describe("formatXlm", () => {
  it.each([
    [0n, "0"],
    [1n, "0.0000001"],
    [10_000_000n, "1"],
    [125_000_000n, "12.50"],
    [123_456_789n, "12.3456789"],
    [12_500_000_000n, "1,250"],
    [99_950_000_000_000n, "9,995,000"],
    [-5_000_000n, "-0.50"],
  ])("formats %s stroops as %s", (stroops, text) => {
    expect(formatXlm(stroops)).toBe(text);
  });

  it("stays exact beyond the safe range of number", () => {
    expect(formatXlm(2n ** 127n - 1n)).toBe(
      "17,014,118,346,046,923,173,168,730,371,588.4105727",
    );
  });
});

describe("parseXlm", () => {
  it.each([
    ["0", 0n],
    ["12.5", 125_000_000n],
    [" 1250 ", 12_500_000_000n],
    ["0.0000001", 1n],
    ["17014118346046923173168730371588.4105727", 2n ** 127n - 1n],
  ])("reads %j", (text, stroops) => {
    expect(parseXlm(text)).toBe(stroops);
  });

  it.each(["", ".", "1.", ".5", "-1", "1e3", "1,250", "0.00000001", "abc"])(
    "refuses %j",
    (text) => {
      expect(parseXlm(text)).toBeUndefined();
    },
  );
});
