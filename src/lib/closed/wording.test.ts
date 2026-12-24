import { expect, it } from "vitest";
import { closedText } from "./wording";

const collection = { total: 50n, amount: 10n };

it("says who is getting money back until everyone has it", () => {
  expect(closedText({ ...collection, left: 4 })).toContain("is getting");
  expect(closedText({ ...collection, left: 5 })).toContain("everyone got");
});
