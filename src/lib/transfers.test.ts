import { Account, Keypair, MuxedAccount, StrKey } from "@stellar/stellar-sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { rpcServer, xlmContractId } from "./stellar";
import { readTransfer } from "./transfers";

const AVAILABLE = 50_000_000n;
const account = Keypair.random().publicKey();
const wallet = StrKey.encodeContract(new Uint8Array(32).fill(7));

function form(address: string, amount: string): FormData {
  const data = new FormData();
  data.set("address", address);
  data.set("amount", amount);
  return data;
}

async function problems(address: string, amount = "2") {
  const result = await readTransfer(form(address, amount), AVAILABLE);
  return "problems" in result ? result.problems : {};
}

function addressIsUsed(used: boolean) {
  vi.spyOn(rpcServer, "getLedgerEntries").mockImplementation((...keys) =>
    Promise.resolve({
      latestLedger: 1,
      entries: used ? keys.map((key) => entryFor(key)) : [],
    }),
  );
}

// Only the key matters: it is how the app matches answers to questions.
function entryFor(key: unknown) {
  const { contractData } = key as { contractData?: { key: unknown } };
  return {
    key,
    val: { type: "contractData", contractData: { key: contractData?.key, val: 1 } },
  } as never;
}

describe("readTransfer", () => {
  beforeEach(() => addressIsUsed(true));

  it("accepts an account or a wallet, and up to all the money", async () => {
    expect(await readTransfer(form(` ${account} `, "5"), AVAILABLE)).toEqual({
      address: account,
      amount: AVAILABLE,
    });
    expect(await problems(wallet, "0.0000001")).toEqual({});
  });

  it.each([
    ["nothing", "", "Enter an address"],
    ["part of an address", account.slice(0, 55), "not a full Stellar address"],
    ["a wrong letter", `${account.slice(0, 55)}${account.endsWith("A") ? "B" : "A"}`, "not a full"],
    ["a secret key", Keypair.random().secret(), "secret key"],
    ["a muxed address", new MuxedAccount(new Account(account, "0"), "1").accountId(), "start with M"],
    ["the token itself", xlmContractId, "would be lost"],
  ])("refuses %s", async (_, address, message) => {
    expect((await problems(address)).address).toContain(message);
  });

  it.each(["", "0", "-1", "abc", "1.00000001"])(
    "refuses the amount %j",
    async (amount) => {
      expect((await problems(account, amount)).amount).toContain(
        "Enter an amount",
      );
    },
  );

  it("refuses more than there is", async () => {
    expect((await problems(account, "5.0000001")).amount).toBe(
      "Only 5 XLM is available.",
    );
  });

  it("asks for at least 1 XLM when the account is new", async () => {
    addressIsUsed(false);
    expect((await problems(account, "0.9999999")).address).toContain(
      "at least 1 XLM",
    );
    expect(await problems(account, "1")).toEqual({});
  });

  it("refuses a wallet address where there is no wallet", async () => {
    addressIsUsed(false);
    expect((await problems(wallet)).address).toContain("no wallet");
  });
});
