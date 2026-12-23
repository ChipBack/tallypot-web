import { Address, nativeToScVal, StrKey, xdr } from "@stellar/stellar-sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "../config";
import { readStorage, storageKey } from "../contract-storage";
import { xlmContractId } from "../stellar";
import {
  getGroup,
  getMembers,
  getMinNotice,
  getPendingChanges,
  listCollections,
  listGroups,
  statusOf,
} from "./read";

vi.mock("../contract-storage", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readStorage: vi.fn(),
}));

const wallet = (byte: number) =>
  StrKey.encodeContract(new Uint8Array(32).fill(byte));
const [ANN, BEN, CAT, DAN] = [wallet(1), wallet(2), wallet(3), wallet(4)];
const NOW = 1_000_000;

const u32 = (value: number) => nativeToScVal(value, { type: "u32" });
const u64 = (value: number) => nativeToScVal(value, { type: "u64" });
const i128 = (value: number) => nativeToScVal(value, { type: "i128" });
const address = (value: string) => Address.fromString(value).toScVal();
const struct = (fields: Record<string, xdr.ScVal>) =>
  xdr.ScVal.scvMap(
    Object.entries(fields).map(
      ([key, val]) => new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(key), val }),
    ),
  );

const group = (officers: string[], members = 0, token = xlmContractId) =>
  struct({
    member_count: u32(members),
    name: nativeToScVal("Hall"),
    officers: xdr.ScVal.scvVec(officers.map(address)),
    token: address(token),
  });
const collection = (groupId: number, total: number) =>
  struct({
    deadline: u64(NOW),
    group_id: u32(groupId),
    target: i128(100),
    title: nativeToScVal("Rent"),
    total: i128(total),
  });
const change = (old: string, next: string, expiresAt = NOW) =>
  struct({ expires_at: u64(expiresAt), new: address(next), old: address(old) });

let records: Map<string, xdr.ScVal>;
const save = (key: xdr.ScVal, value: xdr.ScVal) =>
  records.set(key.toXdr("base64"), value);

function saveSettings(settings: Record<string, xdr.ScVal>) {
  save(
    xdr.ScVal.scvLedgerKeyContractInstance(),
    xdr.ScVal.scvContractInstance(
      new xdr.ScContractInstance({
        executable: xdr.ContractExecutable.contractExecutableWasm(
          new Uint8Array(32),
        ),
        storage: Object.entries(settings).map(
          ([name, val]) => new xdr.ScMapEntry({ key: storageKey(name), val }),
        ),
      }),
    ),
  );
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW * 1000 });
  records = new Map();
  vi.mocked(readStorage).mockImplementation((_, keys) => {
    expect(keys.length).toBeLessThanOrEqual(200);
    return Promise.resolve(keys.map((key) => records.get(key.toXdr("base64"))));
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Object.assign(config, { backendUrl: "" });
});

describe("listGroups", () => {
  beforeEach(() => {
    saveSettings({ NextGroupId: u32(4) });
    save(storageKey("Group", u32(0)), group([ANN, BEN, CAT]));
    save(storageKey("Group", u32(1)), group([BEN, CAT, DAN]));
    save(storageKey("Member", u32(1), address(ANN)), nativeToScVal(true));
    save(storageKey("Group", u32(2)), group([BEN, CAT, DAN]));
    save(storageKey("Group", u32(3)), group([ANN, BEN, CAT], 0, CAT));
  });

  it("finds a person's groups and their role, newest first", async () => {
    expect(await listGroups(ANN)).toEqual([
      { id: 1, name: "Hall", role: "member" },
      { id: 0, name: "Hall", role: "officer" },
    ]);
  });

  it("shows someone who is both as an officer", async () => {
    save(storageKey("Member", u32(0), address(ANN)), nativeToScVal(true));
    expect(await listGroups(ANN)).toContainEqual(
      expect.objectContaining({ id: 0, role: "officer" }),
    );
  });

  it("adds older groups from the backend, but believes only the contract", async () => {
    saveSettings({ NextGroupId: u32(300) });
    save(storageKey("Group", u32(299)), group([ANN, BEN, CAT]));
    Object.assign(config, { backendUrl: "https://backend.example/" });
    const fetch = vi.fn(() =>
      Promise.resolve(
        Response.json([
          { groupId: 0, role: "member" },
          { groupId: 2, role: "officer" },
          { groupId: "x" },
        ]),
      ),
    );
    vi.stubGlobal("fetch", fetch);

    expect(await listGroups(ANN)).toEqual([
      { id: 299, name: "Hall", role: "officer" },
      { id: 0, name: "Hall", role: "officer" },
    ]);
    expect(fetch).toHaveBeenCalledWith(
      `https://backend.example/wallets/${ANN}/groups`,
      expect.anything(),
    );
  });

  it.each([
    ["is down", () => Promise.reject(new Error("down"))],
    ["answers with an error", () => Promise.resolve(new Response("", { status: 500 }))],
    ["answers with nonsense", () => Promise.resolve(Response.json({ a: 1 }))],
  ])("still works when the backend %s", async (_, answer) => {
    Object.assign(config, { backendUrl: "https://backend.example" });
    vi.stubGlobal("fetch", vi.fn(answer));
    expect(await listGroups(ANN)).toHaveLength(2);
  });
});

describe("listCollections", () => {
  it("lists only this group's collections, newest first", async () => {
    saveSettings({ NextCollectionId: u32(3) });
    save(storageKey("Collection", u32(0)), collection(7, 100));
    save(storageKey("Collection", u32(1)), collection(8, 0));
    save(storageKey("Collection", u32(2)), collection(7, 0));

    const found = await listCollections(7);
    expect(found.map(({ id, status }) => [id, status])).toEqual([
      [2, "Open"],
      [0, "Funded"],
    ]);
  });

  it("is empty before anyone has opened one", async () => {
    saveSettings({});
    expect(await listCollections(7)).toEqual([]);
  });

  it("closes a collection just after its deadline, unless it was funded", () => {
    const at = (now: number, total = 99n) =>
      statusOf({ total, target: 100n, deadline: 50n } as never, BigInt(now));
    expect(at(50)).toBe("Open");
    expect(at(51)).toBe("Failed");
    expect(at(51, 100n)).toBe("Funded");
  });
});

describe("getPendingChanges", () => {
  const pending = async (value: xdr.ScVal) => {
    save(storageKey("OfficerChange", u32(0), address(ANN)), value);
    return getPendingChanges(0, [ANN, BEN, CAT]);
  };

  it("shows a change with who proposed it", async () => {
    expect(await pending(change(BEN, DAN))).toEqual([
      { proposer: ANN, old: BEN, new: DAN, expires_at: BigInt(NOW) },
    ]);
  });

  it.each([
    ["has expired", change(BEN, DAN, NOW - 1)],
    ["is about someone who already left", change(DAN, wallet(5))],
    ["adds someone who is already an officer", change(BEN, CAT)],
  ])("hides one that %s", async (_, value) => {
    expect(await pending(value)).toEqual([]);
  });
});

describe("a group", () => {
  it("is refused if it is missing or does not use XLM", async () => {
    await expect(getGroup(0)).rejects.toThrow("could not find");
    save(storageKey("Group", u32(0)), group([ANN, BEN, CAT], 0, DAN));
    await expect(getGroup(0)).rejects.toThrow("does not use XLM");
  });

  it("gives members in pages of 20", async () => {
    for (let i = 0; i < 23; i += 1) {
      save(storageKey("MemberAt", u32(0), u32(i)), address(wallet(i + 10)));
    }
    expect(await getMembers(0, 0, 23)).toHaveLength(20);
    expect(await getMembers(0, 20, 23)).toEqual([
      wallet(30),
      wallet(31),
      wallet(32),
    ]);
    expect(await getMembers(0, 0, 0)).toEqual([]);
  });

  it("reads the shortest wait from the contract", async () => {
    saveSettings({ MinNotice: u64(60) });
    expect(await getMinNotice()).toBe(60n);
  });
});
