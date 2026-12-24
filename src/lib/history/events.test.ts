import { describe, expect, it } from "vitest";
import { xlmContractId } from "../stellar";
import {
  PAGE_SIZE,
  readGroupEvent,
  readPage as readRows,
  readWalletEvent,
} from "./events";

const PAID = {
  id: "0027555870221225984-0000000001",
  type: "paid",
  collectionId: 53,
  payoutId: null,
  address: "CANA",
  amount: "100000000",
  at: "2026-12-24T09:01:54.000Z",
  txHash: "ae07",
};

const readPage = (rows: unknown) => readRows(rows, readGroupEvent);

describe("a page of a group's history", () => {
  it("reads amounts and times", () => {
    expect(readPage([PAID])).toEqual({
      events: [
        {
          id: PAID.id,
          type: "paid",
          collectionId: 53,
          address: "CANA",
          amount: 100_000_000n,
          at: 1_798_102_914n,
          txHash: "ae07",
        },
      ],
    });
  });

  it("reads a closed collection, which has no address", () => {
    const row = { ...PAID, type: "collection_closed", address: null };
    expect(readPage([row]).events).toMatchObject([
      { type: "collection_closed", address: undefined, amount: 100_000_000n },
    ]);
  });

  it("reads the officer behind a payout, if the backend knows", () => {
    const row = { ...PAID, type: "payout_approved", by: "CBEN" };
    const { events } = readPage([row, { ...row, by: null }]);
    expect(events.map(({ by }) => by)).toEqual(["CBEN", undefined]);
  });

  it.each([
    ["an unknown type", { type: "officer_changed" }],
    ["no address", { address: null }],
    ["no amount", { amount: null }],
    ["a bad time", { at: "soon" }],
  ])("leaves out a row with %s", (_, change) => {
    expect(readPage([{ ...PAID, ...change }, PAID]).events).toHaveLength(1);
  });

  it("continues after the last row of a full page, even one it leaves out", () => {
    const rows = Array.from({ length: PAGE_SIZE }, () => PAID);
    rows[PAGE_SIZE - 1] = { ...PAID, id: "0001", type: "new" };
    expect(readPage(rows).next).toBe("0001");
    expect(readPage(rows.slice(1)).next).toBeUndefined();
  });

  it("refuses an answer that is not a list", () => {
    expect(() => readPage({ error: "x" })).toThrow();
  });
});

describe("a page of a wallet's history", () => {
  const readMine = (rows: unknown) => readRows(rows, readWalletEvent);
  const paid = { ...PAID, groupId: 7, by: null, token: xlmContractId };
  const sent = {
    ...paid,
    type: "sent",
    groupId: null,
    collectionId: null,
    address: "CBEN",
  };

  it("reads payments, and money sent and received with the other wallet", () => {
    const { events } = readMine([paid, sent, { ...sent, type: "received" }]);
    expect(events).toEqual([
      expect.objectContaining({ type: "paid", collectionId: 53 }),
      {
        id: PAID.id,
        type: "sent",
        address: "CBEN",
        amount: 100_000_000n,
        at: 1_798_102_914n,
        txHash: "ae07",
      },
      expect.objectContaining({ type: "received", address: "CBEN" }),
    ]);
  });

  it.each([
    ["another token", { token: "CWORTHLESS" }],
    ["no token", { token: undefined }],
    ["an unknown type", { type: "payout_requested" }],
    ["no collection, though it is a payment", { collectionId: null }],
    ["no address", { address: null }],
  ])("leaves out a row with %s", (_, change) => {
    expect(readMine([{ ...paid, ...change }, sent]).events).toHaveLength(1);
  });

  it("continues after a full page of another token", () => {
    const rows = Array.from({ length: PAGE_SIZE }, (_, i) => ({
      ...paid,
      id: String(900 - i),
      token: "CWORTHLESS",
    }));
    expect(readMine(rows)).toEqual({ events: [], next: "801" });
  });
});
