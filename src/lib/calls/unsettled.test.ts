import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { findUnsettled, forgetUnsettled, keepUnsettled } from "./unsettled";

const HOUR = 60 * 60_000;
const saved = new Map<string, string>();
const localStorage = {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => void saved.set(key, value),
};
const call = (signature: string) => ({
  signature,
  expiresAtLedger: 130,
  knownBy: Date.now(),
});

beforeEach(() => {
  saved.clear();
  vi.useFakeTimers();
  vi.stubGlobal("window", { localStorage });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("keeps one call for each key until it is forgotten", () => {
  keepUnsettled("a", call("1"));
  keepUnsettled("b", call("2"));
  forgetUnsettled("a", "1");
  expect(findUnsettled("a")).toBeUndefined();
  expect(findUnsettled("b")).toEqual(call("2"));
});

it("does not forget a later call by mistake", () => {
  keepUnsettled("a", call("2"));
  forgetUnsettled("a", "1");
  expect(findUnsettled("a")?.signature).toBe("2");
});

it("forgets a call after a day", () => {
  keepUnsettled("a", call("1"));
  vi.advanceTimersByTime(23 * HOUR);
  expect(findUnsettled("a")).toBeDefined();
  vi.advanceTimersByTime(HOUR);
  expect(findUnsettled("a")).toBeUndefined();
});

it("remembers while the page is open if the browser blocks storage", () => {
  vi.stubGlobal("window", {});
  keepUnsettled("a", call("1"));
  expect(findUnsettled("a")).toBeDefined();
  forgetUnsettled("a", "1");
  expect(findUnsettled("a")).toBeUndefined();
});

it("starts empty when the saved list is damaged", () => {
  saved.set("chipback:unsettled", "{");
  expect(findUnsettled("a")).toBeUndefined();
});
