import { describe, expect, it, vi } from "vitest";
import { type CallRecords, settleCall } from "./settlement";

const EXPIRES = 100;
const noWait = () => Promise.resolve();

function records(answers: Partial<CallRecords>): CallRecords {
  return {
    transactionStatus: () => Promise.resolve("NOT_FOUND"),
    latestLedger: () => Promise.resolve(50),
    hasHappened: () => Promise.resolve(false),
    ...answers,
  };
}

describe("settleCall", () => {
  it("reports a call that succeeded", async () => {
    const outcome = await settleCall(
      { hash: "ab", expiresAtLedger: EXPIRES },
      records({ transactionStatus: () => Promise.resolve("SUCCESS") }),
      noWait,
    );
    expect(outcome).toEqual({ status: "succeeded", hash: "ab" });
  });

  it("reports a call that failed on the network", async () => {
    const outcome = await settleCall(
      { hash: "ab", expiresAtLedger: EXPIRES },
      records({ transactionStatus: () => Promise.resolve("FAILED") }),
      noWait,
    );
    expect(outcome).toEqual({ status: "failed", hash: "ab" });
  });

  it("knows a call that failed because its copy went through", async () => {
    const outcome = await settleCall(
      { hash: "ab", expiresAtLedger: EXPIRES },
      records({
        transactionStatus: () => Promise.resolve("FAILED"),
        hasHappened: () => Promise.resolve(true),
      }),
      noWait,
    );
    expect(outcome).toEqual({ status: "succeeded" });
  });

  it("keeps checking the same transaction until it is found", async () => {
    const transactionStatus = vi
      .fn<CallRecords["transactionStatus"]>()
      .mockResolvedValueOnce("NOT_FOUND")
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue("SUCCESS");
    const outcome = await settleCall(
      { hash: "ab", expiresAtLedger: EXPIRES },
      records({ transactionStatus }),
      noWait,
    );
    expect(outcome.status).toBe("succeeded");
    expect(transactionStatus.mock.calls).toEqual([["ab"], ["ab"], ["ab"]]);
  });

  it("looks for the record when the relay's reply was lost", async () => {
    const hasHappened = vi
      .fn<CallRecords["hasHappened"]>()
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);
    const outcome = await settleCall(
      { expiresAtLedger: EXPIRES },
      records({ hasHappened }),
      noWait,
    );
    expect(outcome).toEqual({ status: "succeeded" });
  });

  it("only gives up once the signature has certainly expired", async () => {
    let ledger = EXPIRES;
    const outcome = await settleCall(
      { hash: "ab", expiresAtLedger: EXPIRES },
      records({ latestLedger: () => Promise.resolve(ledger++) }),
      noWait,
    );
    expect(outcome).toEqual({ status: "failed" });
    expect(ledger).toBe(EXPIRES + 7);
  });

  it("does not miss a call that lands in the last ledger", async () => {
    const outcome = await settleCall(
      { expiresAtLedger: EXPIRES },
      records({
        latestLedger: () => Promise.resolve(EXPIRES + 50),
        hasHappened: () => Promise.resolve(true),
      }),
      noWait,
    );
    expect(outcome.status).toBe("succeeded");
  });

  it("does not guess after the network has dropped its records", async () => {
    const outcome = await settleCall(
      { expiresAtLedger: EXPIRES },
      records({ latestLedger: () => Promise.resolve(EXPIRES + 601) }),
      noWait,
    );
    expect(outcome).toEqual({ status: "unknown" });
  });

  it("stops when the person leaves the page", async () => {
    const controller = new AbortController();
    const settling = settleCall(
      { hash: "ab", expiresAtLedger: EXPIRES },
      records({}),
      () => Promise.resolve(controller.abort()),
      controller.signal,
    );
    await expect(settling).rejects.toThrow("aborted");
  });
});
