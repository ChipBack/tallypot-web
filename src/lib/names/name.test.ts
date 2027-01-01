import { describe, expect, it } from "vitest";
import { findSharedNames, nameProblem, tidyName } from "./name";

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

describe("findSharedNames", () => {
  const shared = (...names: string[]) => [
    ...findSharedNames(
      new Map(names.map((name, index) => [`C${index}`, name] as const)),
    ),
  ];

  it("marks everyone with the same name, and nobody else", () => {
    expect(shared("Ada", "Ben", "Ada", "Zoe", "Ada")).toEqual([
      "C0",
      "C2",
      "C4",
    ]);
    expect(shared("Ada", "Ada B", "Adam")).toEqual([]);
    expect(shared()).toEqual([]);
  });

  it.each([
    ["capitals", "ada obi"],
    ["other spaces", "Ada\u00a0\u3000Obi"],
    ["no space", "AdaObi"],
    ["wide letters", "\uff21da Obi"],
    ["a character that draws nothing", "Ada\ufe0f Obi\u3164"],
  ])("sees through %s", (_, name) => {
    expect(nameProblem(tidyName(name))).toBeUndefined();
    expect(shared("Ada Obi", name)).toEqual(["C0", "C1"]);
  });

  it("sees through accents typed on their own", () => {
    expect(shared("Zo\u00e9", "Zoe\u0301")).toHaveLength(2);
    expect(shared("Zo\u00e9", "Zoe")).toEqual([]);
  });
});
