import { Address, Keypair, xdr } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { pickCreatedGroup } from "./created-group";

const ana = Keypair.random().publicKey();
const ben = Keypair.random().publicKey();

const created = (txHash: string, id: number, creator: string) => ({
  txHash,
  topic: [xdr.ScVal.scvSymbol("group_created"), xdr.ScVal.scvU32(id)],
  value: xdr.ScVal.scvMap([
    new xdr.ScMapEntry({
      key: xdr.ScVal.scvSymbol("creator"),
      val: Address.fromString(creator).toScVal(),
    }),
  ]),
});
const events = [
  created("a", 0, ana),
  created("b", 7, ana),
  created("c", 8, ben),
];

describe("pickCreatedGroup", () => {
  it("goes by the transaction when we know it", () => {
    expect(pickCreatedGroup(events, ana, "a")).toBe(0);
    expect(pickCreatedGroup(events, ana, "c")).toBe(8);
  });

  it("does not guess when the transaction has no event yet", () => {
    expect(pickCreatedGroup(events, ana, "d")).toBeUndefined();
  });

  it("takes the creator's newest group when the reply was lost", () => {
    expect(pickCreatedGroup(events, ana, undefined)).toBe(7);
    expect(pickCreatedGroup([], ana, undefined)).toBeUndefined();
  });
});
