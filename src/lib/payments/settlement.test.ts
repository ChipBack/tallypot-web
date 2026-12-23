import { describe, expect, it, vi } from "vitest";
import { type PaymentRecords, settlePayment } from "./settlement";

const EXPIRES = 100;
const noWait = () => Promise.resolve();

function records(answers: Partial<PaymentRecords>): PaymentRecords {
  return {
    transactionStatus: () => Promise.resolve("NOT_FOUND"),
    latestLedger: () => Promise.resolve(50),
    hasPaid: () => Promise.resolve(false),
    ...answers,
  };
}

describe("settlePayment", () => {
  it("reports a payment that succeeded", async () => {
    const outcome = await settlePayment(
      { hash: "ab", expiresAtLedger: EXPIRES },
      records({ transactionStatus: () => Promise.resolve("SUCCESS") }),
      noWait,
    );
    expect(outcome).toEqual({ status: "paid", hash: "ab" });
  });

  it("reports a payment that failed on the network", async () => {
    const outcome = await settlePayment(
      { hash: "ab", expiresAtLedger: EXPIRES },
      records({ transactionStatus: () => Promise.resolve("FAILED") }),
      noWait,
    );
    expect(outcome).toEqual({ status: "failed", hash: "ab" });
  });

  it("keeps checking the same transaction until it is found", async () => {
    const transactionStatus = vi
      .fn<PaymentRecords["transactionStatus"]>()
      .mockResolvedValueOnce("NOT_FOUND")
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue("SUCCESS");
    const outcome = await settlePayment(
      { hash: "ab", expiresAtLedger: EXPIRES },
      records({ transactionStatus }),
      noWait,
    );
    expect(outcome.status).toBe("paid");
    expect(transactionStatus.mock.calls).toEqual([["ab"], ["ab"], ["ab"]]);
  });

  it("asks the contract when the relay's reply was lost", async () => {
    const hasPaid = vi
      .fn<PaymentRecords["hasPaid"]>()
      .mockResolvedValueOnce(false)
      .mockResolvedValue(true);
    const outcome = await settlePayment(
      { expiresAtLedger: EXPIRES },
      records({ hasPaid }),
      noWait,
    );
    expect(outcome).toEqual({ status: "paid" });
  });

  it("only gives up once the signature has certainly expired", async () => {
    let ledger = EXPIRES;
    const outcome = await settlePayment(
      { hash: "ab", expiresAtLedger: EXPIRES },
      records({ latestLedger: () => Promise.resolve(ledger++) }),
      noWait,
    );
    expect(outcome).toEqual({ status: "failed" });
    expect(ledger).toBe(EXPIRES + 7);
  });

  it("does not miss a payment that lands in the last ledger", async () => {
    const outcome = await settlePayment(
      { expiresAtLedger: EXPIRES },
      records({
        latestLedger: () => Promise.resolve(EXPIRES + 50),
        hasPaid: () => Promise.resolve(true),
      }),
      noWait,
    );
    expect(outcome.status).toBe("paid");
  });

  it("stops when the person leaves the page", async () => {
    const controller = new AbortController();
    const settling = settlePayment(
      { hash: "ab", expiresAtLedger: EXPIRES },
      records({}),
      () => Promise.resolve(controller.abort()),
      controller.signal,
    );
    await expect(settling).rejects.toThrow("aborted");
  });
});
