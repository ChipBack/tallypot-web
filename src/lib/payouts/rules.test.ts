import { describe, expect, it } from "vitest";
import type { PayoutDetails } from "./payouts";
import {
  approvalProblem,
  canCancel,
  chipBackShare,
  failureReason,
  findLivePayout,
  noteProblem,
  payoutPhase,
  sendingProblem,
} from "./rules";

const PAYABLE = 1_000;
const EXPIRES = 2_000;

function payout(changes: Partial<PayoutDetails> = {}): PayoutDetails {
  return {
    id: 1,
    collection_id: 0,
    payee: "payee",
    amount: 100n,
    note: "Food",
    requested_by: "ana",
    approved_by: null,
    payable_at: null,
    expires_at: BigInt(EXPIRES),
    status: "Pending",
    ...changes,
  };
}

const approved = payout({
  status: "Approved",
  approved_by: "ben",
  payable_at: BigInt(PAYABLE),
});

const funds = {
  collection: { balance: 100n },
  group: { officers: ["ana", "ben", "cleo"] },
};

describe("payoutPhase", () => {
  it("follows a request until it expires", () => {
    expect(payoutPhase(payout(), EXPIRES)).toBe("requested");
    expect(payoutPhase(payout(), EXPIRES + 1)).toBe("expired");
  });

  it.each([
    [PAYABLE - 1, "waiting"],
    [PAYABLE, "ready"],
    [EXPIRES, "ready"],
    // The contract still says Approved here.
    [EXPIRES + 1, "expired"],
  ])("shows an approved payout at %i as %s", (now, phase) => {
    expect(payoutPhase(approved, now)).toBe(phase);
  });

  it.each([
    ["Executed", "paid"],
    ["Failed", "failed"],
    ["Cancelled", "cancelled"],
  ] as const)("keeps %s as %s for ever", (status, phase) => {
    expect(payoutPhase({ ...approved, status }, EXPIRES + 1)).toBe(phase);
  });
});

describe("findLivePayout", () => {
  it("finds the approved payout until it expires", () => {
    const payouts = [payout({ id: 2 }), approved];
    expect(findLivePayout(payouts, PAYABLE - 1)).toBe(approved);
    expect(findLivePayout(payouts, PAYABLE)).toBe(approved);
    expect(findLivePayout(payouts, EXPIRES + 1)).toBeUndefined();
  });
});

// The numbers come from the contract's own tests and rules.
describe("chipBackShare", () => {
  it.each([
    ["nothing is spent", { total: 150n, amount: 50n, left: 0, balance: 150n }, 50n],
    ["one person left", { total: 150n, amount: 50n, left: 1, balance: 100n }, 50n],
    ["some is spent", { total: 150n, amount: 50n, left: 0, balance: 30n }, 10n],
    ["it does not divide", { total: 150n, amount: 50n, left: 0, balance: 100n }, 33n],
    ["the last one takes the rest", { total: 150n, amount: 50n, left: 2, balance: 34n }, 34n],
    ["everyone has left", { total: 150n, amount: 50n, left: 3, balance: 0n }, 0n],
  ])("is an equal share when %s", (_, collection, share) => {
    expect(chipBackShare(collection)).toBe(share);
  });

  it("never adds up to more than the balance", () => {
    let balance = 100n;
    const shares = [0, 1, 2].map((left) => {
      const share = chipBackShare({ total: 150n, amount: 50n, left, balance });
      balance -= share;
      return share;
    });
    expect(shares).toEqual([33n, 33n, 34n]);
    expect(balance).toBe(0n);
  });
});

describe("approvalProblem", () => {
  const problem = (
    officer: string,
    request = payout(),
    given = funds,
    live?: PayoutDetails,
  ) => approvalProblem(request, officer, given, live);

  it("lets a different officer approve", () => {
    expect(problem("ben")).toBeUndefined();
  });

  it("refuses the officer who asked and the one being paid", () => {
    expect(problem("ana")).toContain("You asked for this");
    expect(problem("ben", payout({ payee: "ben" }))).toContain("be paid");
  });

  it("refuses when the one who asked was replaced", () => {
    const group = { officers: ["dan", "ben", "cleo"] };
    expect(problem("ben", payout(), { ...funds, group })).toContain(
      "no longer an officer",
    );
  });

  it("refuses more than is left", () => {
    expect(problem("ben", payout({ amount: 101n }))).toContain("money left");
  });

  it("refuses while another approved payout is live", () => {
    expect(problem("ben", payout(), funds, approved)).toContain("first");
  });
});

describe("canCancel", () => {
  it("is only for the person who asked, until the payout has ended", () => {
    expect(canCancel(payout(), "ana", 0)).toBe(true);
    expect(canCancel(approved, "ana", PAYABLE)).toBe(true);
    expect(canCancel(payout(), "ben", 0)).toBe(false);
    expect(canCancel(payout(), undefined, 0)).toBe(false);
    expect(canCancel(payout({ status: "Failed" }), "ana", 0)).toBe(false);
    expect(canCancel(approved, "ana", EXPIRES + 1)).toBe(false);
  });
});

describe("why a payout fails", () => {
  const replaced = { officers: ["ana", "dan", "cleo"] };

  it("warns before it is sent", () => {
    expect(sendingProblem(approved, funds)).toBeUndefined();
    expect(
      sendingProblem(approved, { ...funds, collection: { balance: 99n } }),
    ).toBe("not-enough-money");
    expect(sendingProblem(approved, { ...funds, group: replaced })).toBe(
      "officer-replaced",
    );
  });

  it("does not guess afterwards when an officer was replaced", () => {
    expect(failureReason(approved, funds.group)).toBe("not-enough-money");
    expect(failureReason(approved, replaced)).toBeUndefined();
  });
});

describe("noteProblem", () => {
  it("counts bytes, as the contract does", () => {
    expect(noteProblem("a".repeat(64))).toBeUndefined();
    expect(noteProblem("a".repeat(65))).toContain("too long");
    expect(noteProblem("é".repeat(33))).toContain("too long");
    expect(noteProblem("")).toContain("Say what");
  });
});
