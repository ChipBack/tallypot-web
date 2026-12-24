import { describe, expect, it } from "vitest";
import { nameProblem, tidyName } from "./name";

describe("tidyName", () => {
  it("joins letters with their accents and drops extra spaces", () => {
    expect(tidyName("  Zoe\u0301 \n  Adeyemi ")).toBe("Zo\u00e9 Adeyemi");
  });
});

describe("nameProblem", () => {
  it.each(["Ada", "Zoé 🎉", "أمينة", "🎉".repeat(40)])("accepts %s", (name) => {
    expect(nameProblem(name)).toBeUndefined();
  });

  it.each([
    ["nothing", "", "Type your name"],
    ["41 characters", "a".repeat(41), "too long"],
    ["a character that reverses text", "Ada\u202E", "hidden character"],
    ["a zero-width space", "A\u200Bda", "hidden character"],
    ["a control character", "Ada\u0007", "hidden character"],
  ])("refuses %s", (_, name, problem) => {
    expect(nameProblem(name)).toContain(problem);
  });
});
