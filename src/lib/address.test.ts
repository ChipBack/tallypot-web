import { expect, it } from "vitest";
import { shortAddress } from "./address";

it("shortens an address to its first 5 and last 5 characters", () => {
  const address = `CACE4${"A".repeat(46)}ZU274`;
  expect(shortAddress(address)).toBe("CACE4…ZU274");
});
