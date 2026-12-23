import { Address, Keypair, nativeToScVal, type xdr } from "@stellar/stellar-sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { newestIds, readStorage } from "../contract-storage";
import { xlmContractId } from "../stellar";
import { loadMyGroups } from "./my-groups";
import { fetchWalletGroups } from "./wallet-groups";

vi.mock("../contract-storage", async (original) => ({
  ...(await original<typeof import("../contract-storage")>()),
  newestIds: vi.fn(),
  readStorage: vi.fn(),
}));
vi.mock("./wallet-groups", () => ({ fetchWalletGroups: vi.fn() }));

const ana = Keypair.random().publicKey();
const ben = Keypair.random().publicKey();

const group = (name: string, officer: string, token = xlmContractId) =>
  nativeToScVal(
    {
      name,
      token: Address.fromString(token),
      officers: [Address.fromString(officer)],
      member_count: 1,
    },
    { type: { member_count: [null, "u32"] } },
  );

/** What the contract holds: groups by ID, and the groups Ana is a member of. */
function contract(groups: Record<number, xdr.ScVal>, memberOf: number[] = []) {
  vi.mocked(readStorage).mockImplementation(async (_contract, keys) =>
    keys.map((key) => {
      if (key.type !== "scvVec") throw new Error("Unexpected key");
      const [name, id] = key.vec!;
      if (name?.type !== "scvSymbol" || id?.type !== "scvU32") {
        throw new Error("Unexpected key");
      }
      return name.sym.toString() === "Group"
        ? groups[id.u32]
        : memberOf.includes(id.u32)
          ? nativeToScVal(true)
          : undefined;
    }),
  );
}
const idsOf = (list: { id: number }[]) => list.map(({ id }) => id);

beforeEach(() => {
  vi.resetAllMocks();
  contract(
    {
      0: group("Old", ana),
      5: group("Choir", ana),
      6: group("Not mine", ben),
      7: group("Trip", ben),
      8: group("Other money", ana, "CDWAXCB5AY2OYSSHUQ2RS7NHB5HEPT3I2ENMFCZX3W6TAFANI2U5XF3B"),
    },
    [7],
  );
});

describe("loadMyGroups", () => {
  it("finds groups in the contract, without the backend", async () => {
    vi.mocked(newestIds).mockResolvedValue({ ids: [8, 7, 6, 5], hasAll: true });
    const { mine, others, state } = await loadMyGroups(ana, []);
    expect(mine).toMatchObject([
      { id: 7, name: "Trip", isOfficer: false, isMember: true },
      { id: 5, name: "Choir", isOfficer: true, isMember: false },
    ]);
    expect(others).toEqual([]);
    expect(state).toBe("current");
    expect(fetchWalletGroups).not.toHaveBeenCalled();
  });

  it("asks the backend only when there are older groups", async () => {
    vi.mocked(newestIds).mockResolvedValue({ ids: [7, 6, 5], hasAll: false });
    vi.mocked(fetchWalletGroups).mockResolvedValue({
      ids: [0, 5],
      state: "current",
    });
    expect(idsOf((await loadMyGroups(ana, [])).mine)).toEqual([7, 5, 0]);
  });

  it("says when older groups could be missing", async () => {
    vi.mocked(newestIds).mockResolvedValue({ ids: [6], hasAll: false });
    vi.mocked(fetchWalletGroups).mockResolvedValue({
      ids: [],
      state: "unavailable",
    });
    const { mine, others, state } = await loadMyGroups(ana, [0, 6]);
    expect(idsOf(mine)).toEqual([0]);
    expect(idsOf(others)).toEqual([6]);
    expect(state).toBe("unavailable");
  });

  it("lists only what was opened here when nobody is signed in", async () => {
    const { mine, others } = await loadMyGroups(undefined, [7]);
    expect(mine).toEqual([]);
    expect(idsOf(others)).toEqual([7]);
  });
});
