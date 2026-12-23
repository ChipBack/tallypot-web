import { expect, it } from "vitest";
import { collectionStatus } from "./collection-status";

const collection = { total: 5n, target: 10n, deadline: 100n };

it("is open up to and including the deadline", () => {
  expect(collectionStatus(collection, 100)).toBe("Open");
  expect(collectionStatus(collection, 101)).toBe("Failed");
});

it("stays funded after the deadline", () => {
  expect(collectionStatus({ ...collection, total: 10n }, 101)).toBe("Funded");
});
