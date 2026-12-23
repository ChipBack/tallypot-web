import { describe, expect, it } from "vitest";
import { textProblem } from "./text";

describe("textProblem", () => {
  it("accepts exactly 64 bytes", () => {
    expect(textProblem("a".repeat(64), "Missing")).toBeUndefined();
    expect(textProblem("é".repeat(32), "Missing")).toBeUndefined();
    expect(textProblem("🎉".repeat(16), "Missing")).toBeUndefined();
  });

  it("counts bytes, not characters", () => {
    expect(textProblem("a".repeat(65), "Missing")).toMatch(/too long/);
    expect(textProblem("é".repeat(33), "Missing")).toMatch(/too long/);
    expect(textProblem("🎉".repeat(17), "Missing")).toMatch(/too long/);
  });

  it("asks for a missing text", () => {
    expect(textProblem("", "Give the group a name.")).toBe(
      "Give the group a name.",
    );
  });
});
