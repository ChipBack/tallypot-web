import { afterEach, expect, it, vi } from "vitest";
import { CONTRACT_WITHOUT_CLOSING } from "../closed/rules";
import { config } from "../config";
import { collectionStatus } from "./collection-status";

const collection = {
  total: 50n,
  target: 100n,
  deadline: 100n,
  amount: 10n,
  left: 0,
};
const funded = { ...collection, total: 100n };

afterEach(() => vi.restoreAllMocks());

it("is open up to and including the deadline", () => {
  expect(collectionStatus(collection, 100)).toBe("Open");
  expect(collectionStatus(collection, 101)).toBe("Failed");
});

it("stays funded after the deadline", () => {
  expect(collectionStatus(funded, 101)).toBe("Funded");
});

it.each([100, 101])("is closed below the target at %i", (now) => {
  expect(collectionStatus({ ...funded, left: 1 }, now)).toBe("Closed");
});

it("stays funded while the payers still in meet the target", () => {
  const extra = { ...funded, total: 120n };
  expect(collectionStatus({ ...extra, left: 2 }, 101)).toBe("Funded");
  expect(collectionStatus({ ...extra, left: 3 }, 101)).toBe("Closed");
});

it("keeps a missed target apart from a closed collection", () => {
  // Refunds after a missed target count in `left` too.
  expect(collectionStatus({ ...collection, left: 2 }, 101)).toBe("Failed");
});

it("never closes one on the contract without the rule", () => {
  vi.spyOn(config, "contractId", "get").mockReturnValue(
    CONTRACT_WITHOUT_CLOSING,
  );
  expect(collectionStatus({ ...funded, left: 1 }, 101)).toBe("Funded");
});
