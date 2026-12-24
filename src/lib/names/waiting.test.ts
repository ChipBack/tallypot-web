import { expect, it } from "vitest";
import { pickWaiting } from "./waiting";

it("finds who joined but is not in the group yet, in the same order", () => {
  const joined = ["CZOE", "CMIA", "CADA", "CBEN"];
  expect(pickWaiting(joined, ["CADA"], new Set(["CMIA"]))).toEqual([
    "CZOE",
    "CBEN",
  ]);
});
