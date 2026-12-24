import { expect, test } from "vitest";
import { chipRing } from "./chip-ring";

const base = { target: 15n, amount: 5n, total: 0n, left: 0 };

test("gives every payment its own part", () => {
  expect(chipRing(base)).toEqual({ parts: 3, filled: 0, left: 0 });
  expect(chipRing({ ...base, total: 10n })).toEqual({
    parts: 3,
    filled: 2,
    left: 0,
  });
});

test("rounds up when the last payment goes over the target", () => {
  expect(chipRing({ ...base, target: 11n, total: 10n })).toEqual({
    parts: 3,
    filled: 2,
    left: 0,
  });
});

test("shows shares that were taken back", () => {
  expect(chipRing({ ...base, total: 15n, left: 1 })).toEqual({
    parts: 3,
    filled: 2,
    left: 1,
  });
});

test("stays full while extra payments make up for those who left", () => {
  expect(chipRing({ ...base, total: 25n, left: 1 })).toEqual({
    parts: 3,
    filled: 3,
    left: 0,
  });
  expect(chipRing({ ...base, total: 25n, left: 5 })).toEqual({
    parts: 3,
    filled: 0,
    left: 3,
  });
});

test("shares the ring between many payments", () => {
  const big = { target: 1000n, amount: 5n, left: 3 };
  expect(chipRing({ ...big, total: 0n })).toEqual({
    parts: 36,
    filled: 0,
    left: 0,
  });
  expect(chipRing({ ...big, total: 5n }).filled).toBe(1);
  expect(chipRing({ ...big, total: 995n }).filled).toBe(35);
  expect(chipRing({ ...big, total: 1200n }).filled).toBe(36);
});
