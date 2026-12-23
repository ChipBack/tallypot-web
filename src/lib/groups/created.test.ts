import { nativeToScVal, xdr } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import {
  type ContractEvent,
  isCollection,
  isGroupBy,
  pickCreatedId,
} from "./created";

const event = (txHash: string, ids: number[], value: object): ContractEvent => ({
  txHash,
  topic: [
    xdr.ScVal.scvSymbol("event"),
    ...ids.map((id) => xdr.ScVal.scvU32(id)),
  ],
  value: nativeToScVal(value),
});

describe("pickCreatedId", () => {
  const groups = [
    event("a", [0], { creator: "ana" }),
    event("b", [7], { creator: "ana" }),
    event("c", [8], { creator: "ben" }),
  ];

  it("goes by the transaction when we know it", () => {
    expect(pickCreatedId(groups, "a", isGroupBy("ana"))).toBe(0);
  });

  it("does not guess when the transaction has no event yet", () => {
    expect(pickCreatedId(groups, "d", isGroupBy("ana"))).toBeUndefined();
  });

  it("takes the creator's newest group when the reply was lost", () => {
    expect(pickCreatedId(groups, undefined, isGroupBy("ana"))).toBe(7);
    expect(pickCreatedId([], undefined, isGroupBy("ana"))).toBeUndefined();
  });

  it("finds a collection by its group and title when the reply was lost", () => {
    const opened = [
      event("a", [3, 10], { title: "Tents" }),
      event("b", [3, 11], { title: "Lights" }),
      event("c", [4, 12], { title: "Tents" }),
    ];
    expect(pickCreatedId(opened, undefined, isCollection(3, "Tents"))).toBe(10);
    expect(pickCreatedId(opened, "c", isCollection(3, "Tents"))).toBe(12);
  });
});
