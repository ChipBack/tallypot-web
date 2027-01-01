import { beforeEach, describe, expect, it, vi } from "vitest";
import { rpcServer } from "../stellar";
import { transferXlm } from "../transfers";
import { loadKit } from "../wallet/kit";
import { NotKnownError, post, wakeBackend } from "./backend";
import { getInvite, removeName, replaceInvite } from "./officer";

vi.mock("../wallet/kit");
vi.mock("../transfers");
vi.mock("./backend", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  post: vi.fn(),
  wakeBackend: vi.fn(),
}));

const encoded = (text: string) => ({ toXdr: () => text });
const signed = {
  built: {
    operations: [
      {
        type: "invokeHostFunction",
        func: encoded("call"),
        auth: [encoded("signature")],
      },
    ],
  },
};
const PROOF = { func: "call", auth: ["signature"] };
const sign = vi.fn(async () => signed);
const send = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  sign.mockResolvedValue(signed);
  vi.mocked(loadKit).mockResolvedValue({
    kit: { relayer: { send }, sign },
  } as never);
  vi.mocked(transferXlm).mockReturnValue({
    prepare: async () => ({}),
  } as never);
  vi.spyOn(rpcServer, "getLatestLedger").mockResolvedValue({
    sequence: 100,
  } as never);
});

describe("asking with the passkey", () => {
  it("signs a transfer of nothing to yourself and never sends it", async () => {
    vi.mocked(post).mockResolvedValue({ code: "abc" });
    expect(await getInvite(5, "CADA")).toBe("abc");
    expect(transferXlm).toHaveBeenCalledWith("CADA", "CADA", 0n);
    expect(sign).toHaveBeenCalledOnce();
    expect(post).toHaveBeenCalledWith(5, "invite", PROOF);
    expect(send).not.toHaveBeenCalled();
  });

  it("replaces the code and removes names with the same proof", async () => {
    vi.mocked(post).mockResolvedValueOnce({ code: "new" });
    expect(await replaceInvite(5, "CADA")).toBe("new");
    await removeName(5, "CADA", "CBEN");
    expect(vi.mocked(post).mock.calls).toEqual([
      [5, "invite/replace", PROOF],
      [5, "names/remove", { ...PROOF, address: "CBEN" }],
    ]);
  });

  it("asks for no passkey when the backend is away", async () => {
    vi.mocked(wakeBackend).mockRejectedValue(new Error("away"));
    await expect(getInvite(5, "CADA")).rejects.toThrow("away");
    expect(sign).not.toHaveBeenCalled();
  });

  it("waits for a new group without asking for the passkey again", async () => {
    vi.useFakeTimers();
    vi.mocked(post)
      .mockRejectedValueOnce(new NotKnownError("not yet"))
      .mockResolvedValue({ code: "abc" });
    const asking = getInvite(5, "CADA");
    await vi.runAllTimersAsync();
    vi.useRealTimers();
    expect(await asking).toBe("abc");
    expect(post).toHaveBeenCalledTimes(2);
    expect(sign).toHaveBeenCalledOnce();
  });

  it("does not repeat any other refusal", async () => {
    vi.mocked(post).mockRejectedValue(new Error("no"));
    await expect(getInvite(5, "CADA")).rejects.toThrow("no");
    expect(post).toHaveBeenCalledOnce();
  });
});
