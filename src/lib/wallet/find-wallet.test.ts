import type { rpc } from "@stellar/stellar-sdk";
import type { IndexedContractSummary } from "smart-account-kit";
import { beforeEach, expect, it, vi } from "vitest";
import { config } from "../config";
import { rpcServer } from "../stellar";
import { findWallet } from "./find-wallet";

// A real passkey ID from testnet, and the wallet it created.
const HEX = "6d08ebebd737885c7137245d75e37bead7f5ca0ba68595fc0974ed357a3eef63";
const PASSKEY = Buffer.from(HEX, "hex").toString("base64url");
const WALLET = "CAGFH7ZUAT5RGPBO5DGMJYKEA562FUJJ4OOZWH5B3VMMXOVNG5WOBIX5";

const indexed = {
  contract_id: WALLET,
  birth_wasm_hash: "aa",
  creation_transaction_hash: "bb",
  creation_ledger: 7,
} as IndexedContractSummary;

function indexOf(...contracts: IndexedContractSummary[]) {
  return {
    // The testnet index says that every lookup is incomplete.
    lookupByCredentialId: vi.fn(async (credentialId: string) => ({
      credentialId,
      contracts,
      count: contracts.length,
      schema: 2 as const,
      complete: false,
      indexed_through_ledger: 9,
    })),
  };
}

const getEvents = vi.spyOn(rpcServer, "getEvents");

beforeEach(() => {
  vi.spyOn(rpcServer, "getContractData").mockResolvedValue({
    lastModifiedLedgerSeq: 50,
  } as rpc.Api.LedgerEntryResult);
  getEvents.mockResolvedValue({
    events: [{ txHash: "cc" }],
  } as rpc.Api.GetEventsResponse);
});

it("finds a new wallet on the network, without the index", async () => {
  const index = indexOf();
  expect(await findWallet(PASSKEY, index)).toMatchObject({
    credentialId: PASSKEY,
    contractId: WALLET,
    birthWasmHash: config.accountWasmHash,
    creationTransactionHash: "cc",
    creationLedger: 50,
  });
  expect(getEvents).toHaveBeenCalledWith(
    expect.objectContaining({ startLedger: 50, endLedger: 51 }),
  );
  expect(index.lookupByCredentialId).not.toHaveBeenCalled();
});

it("leaves every check to the kit", async () => {
  const found = await findWallet(PASSKEY, null);
  // With either of these, the kit would trust the wallet more than it should.
  expect(found).not.toHaveProperty("birthConstructorArgsHash");
  expect(found).not.toHaveProperty("publicKey");
});

it("asks the index about a wallet the network has no events for", async () => {
  getEvents.mockRejectedValue(new Error("startLedger is too old"));
  const other = { ...indexed, contract_id: "COTHER" };
  const index = indexOf(other, indexed);
  expect(await findWallet(PASSKEY, index)).toMatchObject({
    contractId: WALLET,
    creationTransactionHash: "bb",
    creationLedger: 7,
  });
  expect(index.lookupByCredentialId).toHaveBeenCalledWith(HEX);

  // Somebody else's wallet that lists the same passkey does not count.
  expect(await findWallet(PASSKEY, indexOf(other))).toBeNull();
});

it("finds nothing if neither of them knows how the wallet was created", async () => {
  getEvents.mockResolvedValue({ events: [] } as unknown as rpc.Api.GetEventsResponse);
  const partial = { ...indexed, creation_transaction_hash: undefined };
  expect(await findWallet(PASSKEY, indexOf(partial))).toBeNull();
  expect(await findWallet(PASSKEY, null)).toBeNull();
});
