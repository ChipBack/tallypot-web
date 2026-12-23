import { describe, expect, it } from "vitest";
import { relayedHash, relayRefusal } from "./relay";

describe("relayRefusal", () => {
  it("is empty when the call was sent", () => {
    expect(relayRefusal({ success: true, hash: "ab" })).toBeUndefined();
  });

  it("explains a call that was never sent", () => {
    expect(
      relayRefusal({ success: false, errorCode: "RATE_LIMITED" }),
    ).toContain("Nothing was sent");
  });

  it.each(["WAIT_TIMEOUT", "TIMEOUT", "RELAY_UNAVAILABLE", undefined])(
    "does not call %s a refusal, because the call may have been sent",
    (errorCode) => {
      expect(relayRefusal({ success: false, errorCode })).toBeUndefined();
    },
  );
});

describe("relayedHash", () => {
  it("reads the hash of a sent call", () => {
    expect(relayedHash({ success: true, hash: "ab" })).toBe("ab");
  });

  it("reads the hash the relay gives when it stops waiting", () => {
    expect(
      relayedHash({
        success: false,
        errorCode: "WAIT_TIMEOUT",
        details: { code: "WAIT_TIMEOUT", details: { id: "1", hash: "ab" } },
      }),
    ).toBe("ab");
  });

  it("is empty when the reply was lost", () => {
    expect(
      relayedHash({ success: false, details: new TypeError("Failed to fetch") }),
    ).toBeUndefined();
  });
});
