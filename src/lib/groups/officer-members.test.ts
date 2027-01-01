import { expect, it } from "vitest";
import { addOfficersLabel } from "./officer-members";

it.each([
  [0, "Pick who to add"],
  [1, "Add 1 officer as a member"],
  [3, "Add 3 officers as members"],
])("for %i officers says %s", (count, label) => {
  expect(addOfficersLabel(count)).toBe(label);
});
