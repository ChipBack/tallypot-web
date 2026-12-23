import { describe, expect, it } from "vitest";
import { formatCountdown, formatDuration } from "./time";

describe("formatDuration", () => {
  it.each([
    [0, "0 seconds"],
    [1, "1 second"],
    [60, "1 minute"],
    [90, "1 minute 30 seconds"],
    [86_400, "1 day"],
    [108_000, "1 day 6 hours"],
    [1_209_600, "14 days"],
  ])("writes %i seconds as %j", (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });
});

describe("formatCountdown", () => {
  it.each([
    [-5, "0:00"],
    [0, "0:00"],
    [42, "0:42"],
    [60, "1:00"],
    [3_909, "1:05:09"],
    [86_399, "23:59:59"],
    [86_400, "1 day"],
  ])("shows %i seconds as %j", (seconds, text) => {
    expect(formatCountdown(seconds)).toBe(text);
  });
});
