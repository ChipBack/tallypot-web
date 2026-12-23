import { describe, expect, it } from "vitest";
import { describeError, UserError } from "./errors";

describe("describeError", () => {
  it("shows a message written for the user", () => {
    expect(describeError(new UserError("Ask an officer."))).toBe(
      "Ask an officer.",
    );
  });

  it("recognises a closed passkey prompt", () => {
    const closed = new DOMException("The operation timed out", "NotAllowedError");
    expect(describeError(closed)).toContain("passkey prompt was closed");
  });

  it("hides technical details", () => {
    expect(describeError(new TypeError("fetch failed"))).not.toContain("fetch");
  });
});
