import { describe, expect, it } from "vitest";
import { alertsStatus, type DeviceFacts, isApplePhone } from "./status";

const saved = { address: "CMIA", endpoint: "https://push/1", key: "key" };
const ready: DeviceFacts = {
  canPush: true,
  isApplePhone: false,
  isOnHomeScreen: false,
  permission: "granted",
  endpoint: saved.endpoint,
  saved,
};

describe("alertsStatus", () => {
  const state = (facts: Partial<DeviceFacts>, wallet: string | undefined = "CMIA") =>
    alertsStatus({ ...ready, ...facts }, wallet).state;

  it("is on only for the wallet that gets the alerts", () => {
    expect(state({})).toBe("on");
    expect(alertsStatus(ready, "CMAX")).toEqual({
      state: "other-wallet",
      address: "CMIA",
    });
  });

  it("still names the wallet when nobody is signed in", () => {
    expect(alertsStatus(ready, undefined)).toEqual({
      state: "other-wallet",
      address: "CMIA",
    });
  });

  it("is off when nothing was saved, even if the browser has a subscription", () => {
    expect(state({ saved: undefined })).toBe("off");
  });

  it("notices that the browser dropped or replaced the subscription", () => {
    expect(state({ endpoint: undefined })).toBe("stopped");
    expect(state({ endpoint: "https://push/2" })).toBe("stopped");
    // Nothing arrives for the other wallet, so this one can simply turn them on.
    expect(state({ endpoint: undefined }, "CMAX")).toBe("off");
  });

  it("puts a block before everything the person cannot use until it is lifted", () => {
    expect(state({ permission: "denied" })).toBe("blocked");
  });

  it("explains what an iPhone needs", () => {
    const iphone = { canPush: false, isApplePhone: true };
    expect(state(iphone)).toBe("needs-home-screen");
    expect(state({ ...iphone, isOnHomeScreen: true })).toBe("needs-update");
    expect(state({ canPush: false })).toBe("unsupported");
  });
});

describe("isApplePhone", () => {
  const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15";

  it.each([
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X)", 5, true],
    [MAC, 5, true], // An iPad.
    [MAC, 0, false],
    ["Mozilla/5.0 (Linux; Android 10; K) Chrome/158.0.0.0 Mobile", 5, false],
  ])("%s with %i touch points", (userAgent, maxTouchPoints, expected) => {
    expect(isApplePhone({ userAgent, maxTouchPoints })).toBe(expected);
  });
});
